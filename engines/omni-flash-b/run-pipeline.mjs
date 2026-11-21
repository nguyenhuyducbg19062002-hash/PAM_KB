#!/usr/bin/env node
// "Chạy pipeline": takes the two files a user dropped (a script and a character list, any names) and advances the film as far as the code can go.
// It never invents anything. Where a MODEL has to do creative work (translate, classify speakers, write the specs, the film brief, the plan of every segment, fix a
// segment a gate refused) it stops, says exactly what is owed and exits 10; when the work is done run it again. When everything passes it writes
//
//     output/<film>/   exactly six files:
//       FINAL_VIDEO_PROMPTS.txt  all-video-prompts.xlsx  reference-id-list.txt  reference-prompts.txt  reference-prompts.xlsx  voice-overlay.xlsx
//
// Usage (from the folder that holds this file):
//   node run-pipeline.mjs                          take the two files in inbox/ (or continue the only unfinished film) and advance
//   node run-pipeline.mjs <film>                   continue that film (the name of its production-<film> folder)
//   node run-pipeline.mjs --script <file> --characters <file>     take these two files (anywhere) instead of inbox/
//   node run-pipeline.mjs --status [<film>]        where every film stands; changes nothing
//   node run-pipeline.mjs --list                   the same as --status without a film
//   node run-pipeline.mjs --keep-language          (with a film) do not ask for an English translation of a non-English script
//   node run-pipeline.mjs --no-voice-tags          (with a film) leave voice-overlay.xlsx as plain lines (default: stage VOICETAGS asks for ElevenLabs v3/v4 emotion tags)
//   node run-pipeline.mjs --no-summaries           (with a film) leave out the Vietnamese segment-summary column of all-video-prompts.xlsx (default: stage SUMMARIES asks for it)
//   node run-pipeline.mjs --selftest              run the whole chain on a built-in sample in a temporary copy; proves this install works
//
// Exit codes: 0 finished (six files written) · 10 a model must do the work named under STAGE, then run again · 2 the user must decide something (which file is
// which, a missing file) · 3 the machine lacks Node/Python/openpyxl (run `node setup-check.mjs`) · 1 an unexpected failure.
//
// Folders: inbox/ (drop the two files here; taken files move to inbox/processed/<film>/) · input-<film>/ (the two files as the pipeline reads them; originals in original/) ·
// production-<film>/ (the workspace: tools, planning, assets, video-full, REPORT.md) · output/<film>/ (the six files).

import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const INBOX = join(ROOT, 'inbox');
const OUTPUT = join(ROOT, 'output');
const TEMPLATE = join(ROOT, 'production-template');
const NODE = process.execPath;
const PY = process.env.PYTHON || 'python';
const SIX = ['FINAL_VIDEO_PROMPTS.txt', 'all-video-prompts.xlsx', 'reference-id-list.txt', 'reference-prompts.txt', 'reference-prompts.xlsx', 'voice-overlay.xlsx'];

const argv = process.argv.slice(2);
const flag = (n) => { const k = argv.indexOf(n); return k >= 0 ? argv[k + 1] : undefined; };
const has = (n) => argv.includes(n);
const positional = argv.filter((a, k) => !a.startsWith('--') && !['--script', '--characters', '--author-copy', '--merge-author', '--prompt-builder', '--prompt-mode'].includes(argv[k - 1]))[0];

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const writeJson = (p, o) => writeFileSync(p, `${JSON.stringify(o, null, 2)}\n`);
const say = (...l) => console.log(l.join('\n'));
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const tail = (s, n = 25) => String(s).trim().split('\n').slice(-n).join('\n');

/** stop and tell the caller what is owed. code 10 = a model's work, 2 = the user's decision */
class Stop extends Error { constructor(code, stage, lines) { super(stage); this.code = code; this.stage = stage; this.lines = lines; } }

/* ------------------------------ helpers ------------------------------ */

function runTool(ws, script, args = [], extraEnv = {}) {
  const env = { ...process.env, ...extraEnv };
  delete env.TRIAL_ROOT;
  const r = spawnSync(NODE, [join(ws, 'tools', script), ...args], { cwd: ws, env, encoding: 'utf8', maxBuffer: 1 << 28 });
  return { code: r.status ?? 1, out: `${r.stdout ?? ''}${r.stderr ?? ''}`, error: r.error };
}

function checkEnvironment() {
  const major = Number(process.versions.node.split('.')[0]);
  const problems = [];
  if (major < 18) problems.push(`Node.js ${process.versions.node} is too old (need >= 18)`);
  const py = spawnSync(PY, ['-c', 'import openpyxl; print(openpyxl.__version__)'], { encoding: 'utf8' });
  if (py.error || py.status !== 0) problems.push(`Python 3 with openpyxl is not available as "${PY}" (${py.error ? 'command not found' : 'openpyxl missing'})`);
  if (problems.length) throw new Stop(3, 'ENVIRONMENT', [...problems, 'Chạy `node setup-check.mjs` để biết đúng lệnh cài còn thiếu (Node >= 18, Python 3, `python -m pip install openpyxl`); máy chỉ có `py`/`python3` thì đặt biến môi trường PYTHON.']);
}

const wsOf = (slug) => join(ROOT, `production-${slug}`);
const inputOf = (slug) => join(ROOT, `input-${slug}`);
const statePath = (slug) => join(wsOf(slug), 'run-state.json');
const loadState = (slug) => (existsSync(statePath(slug)) ? readJson(statePath(slug)) : null);
const saveState = (slug, st) => writeJson(statePath(slug), st);
const filmsOnDisk = () => readdirSync(ROOT).filter((d) => d.startsWith('production-') && existsSync(join(ROOT, d, 'run-state.json'))).map((d) => d.slice('production-'.length));

async function intakeModule() { return import(pathToFileURL(join(TEMPLATE, 'tools', 'intake.mjs')).href); }

/* ------------------------------ intake ------------------------------ */

/** The only builder is omni-prompt/4 (the template's pins: lean, position lock, frame cast, speech fusion, declared references); omni-prompt/5 and /6 were removed 2026-10-29. */
function pinBuilder(ws, builder) {
  if (builder == null || builder === 'omni-prompt/4') return;
  throw new Stop(2, 'FILES', [`--prompt-builder: "${builder}" không hợp lệ (chỉ còn omni-prompt/4; v5 và v6 đã bỏ).`]);
}

/** two file paths → { slug, title } (a new workspace) or the film they already belong to */
async function intake(scriptPath, charsPath, fromInbox) {
  const I = await intakeModule();
  const script = I.readFileFacts(scriptPath);
  const chars = I.readFileFacts(charsPath);
  for (const f of [script, chars]) if (f.suspect) throw new Stop(2, 'FILES', [`File "${f.name}" không phải UTF-8 hợp lệ (nhiều ký tự lỗi: thường là bảng mã cũ của Windows).`, 'Mở file trong trình soạn thảo và lưu lại với bảng mã UTF-8, rồi chạy lại.']);
  const title = I.titleOf(script.text, script.name);
  let slug = I.slugOf(title);
  for (let n = 2; existsSync(wsOf(slug)); n += 1) {
    const st = loadState(slug);
    if (st && st.sources.script.sha256 === script.sha256 && st.sources.characters.sha256 === chars.sha256) return { slug, title: st.title, resumed: true }; // the same two files again: continue that film
    slug = `${I.slugOf(title)}-${n}`;
  }
  cpSync(TEMPLATE, wsOf(slug), { recursive: true });
  pinBuilder(wsOf(slug), flag('--prompt-builder'));
  const inp = inputOf(slug);
  mkdirSync(join(inp, 'original'), { recursive: true });
  writeFileSync(join(inp, 'final script.md'), script.text);
  writeFileSync(join(inp, 'characters.md'), chars.text);
  writeFileSync(join(inp, 'original', script.name), script.text);
  writeFileSync(join(inp, 'original', chars.name), chars.text);
  const st = { schema: 'run-state/1', slug, title, createdAt: new Date().toISOString(), sources: { script: { name: script.name, sha256: script.sha256, bytes: script.bytes }, characters: { name: chars.name, sha256: chars.sha256, bytes: chars.bytes } }, keepLanguage: has('--keep-language'), stage: 'INTAKE' };
  saveState(slug, st);
  if (fromInbox) {
    const dest = join(INBOX, 'processed', slug);
    mkdirSync(dest, { recursive: true });
    for (const f of [scriptPath, charsPath]) if (existsSync(f)) renameSync(f, join(dest, basename(f)));
  }
  return { slug, title, resumed: false };
}

async function takeFiles() {
  const I = await intakeModule();
  const sp = flag('--script');
  const cp = flag('--characters');
  if (sp || cp) {
    if (!sp || !cp) throw new Stop(2, 'FILES', ['Cần cả hai: --script <file kịch bản> và --characters <file danh sách nhân vật>.']);
    for (const p of [sp, cp]) if (!existsSync(p)) throw new Stop(2, 'FILES', [`Không thấy file: ${p}`]);
    return { script: resolve(sp), characters: resolve(cp), fromInbox: false };
  }
  mkdirSync(INBOX, { recursive: true });
  const scan = I.scanInbox(INBOX);
  if (!scan.files.length) {
    if (scan.unsupported.length) throw new Stop(2, 'FILES', [`Chỉ thấy file Word/PDF/bảng tính trong inbox/: ${scan.unsupported.join(', ')}.`, 'Pipeline đọc file văn bản (.md hoặc .txt). Hãy lưu/xuất kịch bản và danh sách nhân vật thành .txt hoặc .md rồi bỏ vào inbox/.']);
    return null;
  }
  if (scan.files.length === 1) throw new Stop(2, 'FILES', [`Chỉ có 1 file trong inbox/ (${basename(scan.files[0])}). Cần đúng 2 file: một kịch bản và một danh sách nhân vật.`]);
  if (scan.files.length > 2) throw new Stop(2, 'FILES', [`Có ${scan.files.length} file trong inbox/ (${scan.files.map((p) => basename(p)).join(', ')}). Mỗi lần chạy cần đúng 2 file; để lại 2 file của một kịch bản (hoặc dùng --script/--characters).`]);
  const [a, b] = scan.files.map(I.readFileFacts);
  for (const f of [a, b]) if (f.suspect) throw new Stop(2, 'FILES', [`File "${f.name}" không phải UTF-8 hợp lệ (nhiều ký tự lỗi: thường là bảng mã cũ của Windows).`, 'Mở file trong trình soạn thảo và lưu lại với bảng mã UTF-8, rồi bỏ lại vào inbox/.']);
  const r = I.classifyPair(a, b);
  if (r.ambiguous) throw new Stop(2, 'FILES', ['Không chắc file nào là kịch bản, file nào là danh sách nhân vật:', ...r.reasons.map((x) => `  - ${x}`), 'Hỏi người dùng, rồi chạy lại với --script <file> --characters <file>.']);
  return { script: r.script.path, characters: r.characters.path, fromInbox: true };
}

/* ------------------------------ stages ------------------------------ */

async function stageLanguage(slug, st) {
  const I = await intakeModule();
  const text = readFileSync(join(inputOf(slug), 'final script.md'), 'utf8');
  const lang = I.detectLanguage(text);
  const chars = I.detectLanguage(readFileSync(join(inputOf(slug), 'characters.md'), 'utf8'));
  st.language = { script: lang.language, characters: chars.language };
  if (lang.language !== 'en' && !st.keepLanguage) {
    throw new Stop(10, 'TRANSLATE', [
      `Kịch bản không phải tiếng Anh (phát hiện: ${lang.language}, tỉ lệ ký tự có dấu ${lang.ratio}).`,
      'Pipeline và các gate chỉ hoạt động với tiếng Anh: id địa điểm lấy từ slugline (dấu tiếng Việt bị bỏ), từ khóa của gate là tiếng Anh, prompt video bằng tiếng Anh.',
      `VIỆC CỦA CLAUDE: dịch kịch bản sang tiếng Anh và ghi đè ${join(`input-${slug}`, 'final script.md')} (bản gốc nguyên vẹn nằm ở input-${slug}/original/). Quy tắc:`,
      '  - giữ cấu trúc (tiêu đề tập, "## Scene N: INT./EXT. PLACE — TIME" hoặc slugline, tên người nói, thứ tự beat) và số beat; không thêm/bớt/gộp ý;',
      '  - dịch cả slugline, hành động và lời thoại; tên riêng giữ nguyên; lời thoại KHÔNG đặt trong dấu ngoặc kép bao ngoài (dấu ngoặc làm prompt thành ""câu"" và hỏng một kiểm tra);',
      '  - chia việc cho nhiều agent theo cảnh nếu dài; ghi lại những gì bỏ/đổi cho người dùng.',
      'Nếu người dùng nói rõ muốn GIỮ ngôn ngữ gốc: chạy lại với --keep-language (không đảm bảo các gate hoạt động đúng).',
      'Xong thì chạy lại: node run-pipeline.mjs ' + slug,
    ]);
  }
}

function stageReader(slug, st) {
  const ws = wsOf(slug);
  const r = runTool(ws, 'parse-source.mjs', ['--input-dir', inputOf(slug)]);
  if (r.code !== 0) {
    throw new Stop(10, 'INPUT', ['Bộ đọc input không đọc được file:', tail(r.out, 30), `VIỆC CỦA CLAUDE: sửa trong input-${slug}/ (KHÔNG sửa bản gốc ở input-${slug}/original/ hay inbox/processed/), theo tools/INPUT-FORMAT.md, rồi chạy lại. Nếu lỗi do nội dung kịch bản mơ hồ, hỏi người dùng.`]);
  }
  const doc = readJson(join(ws, 'source', 'normalized-input.json'));
  st.reader = { ...doc.stats, charactersLayout: doc.readerReport.charactersLayout, skippedLines: doc.readerReport.scriptLines.skipped, warnings: doc.readerReport.warnings.length };
  runTool(ws, 'extract-locations.mjs'); // writes source/locations.auto.json (the worklists read it)
  return doc;
}

function stageSpeakers(slug, doc) {
  // R1 (2026-11-13): a named person on screen with no characters.md entry gets no reference image and is drawn anew in every segment. The reader counts scenes; it never guesses
  const missing = (doc.speakerReport.namedRoles ?? []).filter((r) => r.status === 'missing');
  if (missing.length) {
    throw new Stop(10, 'SPEAKERS', [
      `${missing.length} người có tên xuất hiện trên hình nhưng không có trong characters.md (sẽ không có ảnh tham chiếu, mỗi segment model vẽ một người khác):`,
      ...missing.map((r) => `  - ${r.label}: có mặt ở ${r.presentScenes.join(', ')}${r.lineScenes.length ? `; có thoại ở ${r.lineScenes.join(', ')}` : '; không có thoại'}; được nhắc tên ở ${r.namedScenes.length} cảnh. Bằng chứng: ${r.evidence.map((e) => `${e.scene} "${clip(e.quote, 90)}"`).join(' · ')}`),
      ...(doc.speakerReport.scriptPresence ? ['  ("có mặt" gồm cả cảnh người đó là chủ ngữ của câu hành động, kể cả khi không thoại và cảnh không có dòng Characters: — R3, source/script-presence.json. Tên của con vật, đồ vật, địa danh: ghi vào named-roles.json kèm lý do.)'] : []),
      `VIỆC CỦA CLAUDE: với mỗi người trên, thêm một mục nhân vật vào input-${slug}/characters.md (bản sao; KHÔNG sửa input-${slug}/original/) đúng định dạng các mục đang có: "### CHAR-<TÊN> — <Tên>", **Age:** (theo kịch bản; kịch bản không nói thì ước lượng và ghi "(inferred)"), **Role:** (quan hệ theo kịch bản, trích nguyên văn). Trẻ em: ghi tuổi; bước SPECS sẽ đòi minor: true + ageYears.`,
      `  Nếu người đó đang ở visibleRoles của production-${slug}/source/incidental-speakers.json thì xóa mục đó (thoại của họ sẽ thuộc nhân vật mới).`,
      `  Nếu tên đó KHÔNG phải một người của phim (chữ trên biển hiệu, tên công ty, người đã mất chỉ được nhắc tới) thì ghi vào production-${slug}/source/named-roles.json: { "notCharacters": [ { "label": "<tên>", "why": "<lý do>" } ] }. Không chắc thì HỎI người dùng.`,
      `  Phim đã qua STAGING/PLANS (chạy lại): sau khi thêm nhân vật, (1) đặt họ vào bảng vị trí của các cảnh họ có mặt trong production-${slug}/source/scene-staging.json (gate không gian từ chối người chưa được đặt), (2) đổi tên trần của họ trong khối design và items của các bảng đó thành thẻ @CHAR-…, (3) sửa source/brief-film.md nếu brief còn ghi họ là vai phụ không có ảnh. Plan của các segment họ nói sẽ bị gate trả về FIX; các segment họ có mặt mà không nói được liệt kê trong REPORT.md (mục Nhân vật và ảnh tham chiếu).`,
      'Nhân vật thêm vào là quyết định thiết kế: REPORT.md liệt kê chúng để người dùng duyệt.',
      'Xong thì chạy lại: node run-pipeline.mjs ' + slug,
    ]);
  }
  // R3 G3 (pin source/script-presence.json): a visible incidental role declared in 2+ scenes is one recurring person until each entry says the scenes show different people
  const recurring = (doc.speakerReport.recurringRoles ?? []).filter((r) => r.status === 'unconfirmed');
  if (recurring.length) {
    throw new Stop(10, 'SPEAKERS', [
      `${recurring.length} vai phụ (visibleRoles, không ảnh tham chiếu) được khai ở từ 2 cảnh trở lên với "recurring": false. Nếu đó là CÙNG MỘT người thì model sẽ vẽ một người khác ở mỗi segment:`,
      ...recurring.map((r) => `  - ${r.label}: ${r.scenes.join(', ')}. Bằng chứng: ${r.evidence.map((e) => `${e.scene} "${clip(e.quote, 90)}"`).join(' · ')}`),
      `VIỆC CỦA CLAUDE: đọc lại các cảnh trên trong kịch bản rồi quyết cho từng nhãn:`,
      `  (a) CÙNG một người xuất hiện lại (kịch bản viết "the same …", cùng tên, cùng việc nối tiếp): thêm mục nhân vật vào input-${slug}/characters.md (bản sao; "### CHAR-<TÊN> — <tên chức danh>", **Role:** trích nguyên văn) và xóa các mục visibleRoles của nhãn đó trong production-${slug}/source/incidental-speakers.json; nhân vật mới là quyết định thiết kế, REPORT.md liệt kê để người dùng duyệt.`,
      `  (b) NHIỀU người khác nhau cùng chức danh: ghi vào MỖI mục visibleRoles của nhãn đó "differentPeople": true và "why": "<lý do theo kịch bản>". Vai quần chúng (nhãn số nhiều như NEIGHBORS) không cần làm gì.`,
      '  Không chắc thì HỎI người dùng. Không đoán.',
      'Xong thì chạy lại: node run-pipeline.mjs ' + slug,
    ]);
  }
  const blocked = doc.stats.scenesBlockedByUnmappedSpeaker;
  if (!blocked) return;
  const ws = wsOf(slug);
  const w = runTool(ws, 'spec-worklist.mjs');
  const labels = Object.entries(doc.speakerReport.unmapped);
  throw new Stop(10, 'SPEAKERS', [
    `${blocked} / ${doc.stats.scenes} cảnh đang BỊ CHẶN vì ${labels.length} người nói không có trong characters.md (cảnh bị chặn sẽ không vào phim): ${labels.map(([k, v]) => `${k} (${v.scenes.length} cảnh)`).join(', ')}.`,
    `Chi tiết, câu mẫu và định dạng: production-${slug}/planning/SPEC-WORKLIST.md (mục 1).`,
    'VIỆC CỦA CLAUDE: phân loại từng nhãn trong production-' + slug + '/source/incidental-speakers.json (giọng chỉ nghe → lines[]; người xuất hiện nhưng chung chung → visibleRoles[]; mỗi mục có trích dẫn nguyên văn làm bằng chứng). Không đoán người nói. Một nhân vật quan trọng/lặp lại thiếu trong characters.md thì HỎI người dùng.',
    ...(w.code === 2 ? [tail(w.out, 5)] : []),
    'Xong thì chạy lại: node run-pipeline.mjs ' + slug,
  ]);
}

function stagePrepare(slug) {
  const ws = wsOf(slug);
  const r = runTool(ws, 'pipeline.mjs', ['prepare-assets'], { INPUT_DIR: inputOf(slug) });
  if (r.code === 0) return r.out;
  const w = runTool(ws, 'spec-worklist.mjs');
  const c = runTool(ws, 'check-specs.mjs');
  if (/asset facts failed verification|characters without a sheet spec|has no spec/.test(r.out) || c.code !== 0) {
    throw new Stop(10, 'SPECS', [
      'Chưa đủ spec cho nhân vật / địa điểm / đạo cụ (hoặc spec chưa khớp kịch bản):',
      tail(r.out, 18),
      '--- check-specs ---', tail(c.out, 20),
      `Danh sách việc kèm các câu nguyên văn để trích dẫn: production-${slug}/planning/SPEC-WORKLIST.md${w.code === 2 ? ` (chưa tạo được: ${tail(w.out, 2)})` : ''}`,
      `VIỆC CỦA CLAUDE: viết production-${slug}/tools/spec-characters.mjs, spec-locations.mjs, spec-props.mjs và source/props.curated.json theo chú thích định dạng ở đầu mỗi file và examples/selftest/ (mọi quote phải là chuỗi con NGUYÊN VĂN của input; điều kịch bản không nói thì là quyết định thiết kế, ghi vào mục "inferred"). Kiểm bằng: node tools/check-specs.mjs (chạy trong production-${slug}/).`,
      'Nhân vật ít tuổi: minor: true + ageYears. Ngoại hình/trang phục không có trong kịch bản là đề xuất thiết kế: ghi rõ để báo lại người dùng.',
      ...(existsSync(join(ws, 'source', 'reference-sheets.json')) ? ['Phim ghim source/reference-sheets.json (ảnh CHAR 16:9: toàn thân + cận mặt + 2–4 ô chi tiết): mỗi nhân vật thêm design.wear (tình trạng quần áo, giày, phụ kiện theo địa vị và thói quen, không mặc định nghèo = luộm thuộm, giàu = người mẫu) và details: 2–4 ô chi tiết, mỗi ô nêu một thứ CÓ TRONG wardrobe/hairGrooming/face (vải, phụ kiện đặc trưng, giày, túi, trang sức). Trạng thái nhất thời (ướt, chảy máu, rách…) không ghi vào design. Luật: tools/reference-sheets.mjs.'] : []),
      ...(existsSync(join(ws, 'source', 'spatial-model.json')) ? ['Phim ghim source/spatial-model.json: MỖI địa điểm có khối `space` (nguồn duy nhất của không gian, theo hệ Đông-Tây-Nam-Bắc; xem chú thích đầu tools/spec-locations.mjs và examples/selftest/tools/spec-locations.mjs): orientation, size { width, depth } (mét: rộng Tây→Đông, sâu Nam→Bắc; kích thước chỉ ghi ở đây, không ghi trong shape), shape, sides { north, east, south, west }, openings, objects (at = ô lưới NW..SE hoặc điểm [x, y] mét, against, faces, size? [Đông-Tây, Bắc-Nam] mét, height? mét, fixed, blocks), zones, lights, views.establishing { at, looks }. KHÔNG viết LOCATION_LAYOUT và anchors cho địa điểm đó (code tính ra); core chỉ tả nơi này làm bằng gì, để làm gì, không đặt vị trí trái/phải/hướng. Chữ trong sides/what in thẳng vào prompt nên không có từ chỉ hướng hay trái/phải. Luật: tools/space.mjs.'] : []),
      'Xong thì chạy lại: node run-pipeline.mjs ' + slug,
    ]);
  }
  throw new Stop(10, 'PREPARE', ['prepare-assets thất bại vì lý do khác:', tail(r.out, 25), 'Đọc lỗi, sửa nguyên nhân (thường nằm ở input hoặc spec) rồi chạy lại.']);
}

// source/spatial-model.json: the staging sheet places people IN the space of the location (tools/space.mjs)
const SPATIAL_STAGING_VI = '  Phim ghim source/spatial-model.json (không gian của địa điểm là dữ liệu, tools/space.mjs; _show-full in khối SPACE): mỗi người trong positions có "at" (ô lưới NW..SE, điểm [x, y] tính bằng mét, id trong space của địa điểm như SOFA / MAIN-DOOR, hoặc id một nhân vật khác) + "side" tùy chọn (hướng so với at: north…north-west) + "dist" tùy chọn (mét theo side; mặc định 1 m cạnh người khác, 0,45 m từ mép đồ vật; hai người đứng sát vai khoảng 0,6 m) + "facing" bắt buộc (hướng, id, hoặc nhân vật); hai người cách nhau dưới 0,3 m bị từ chối (đứng trùng chỗ). "place" (câu tả, tùy chọn) không dùng trái/phải hay từ chỉ hướng và phải nêu đúng vật mà at chỉ tới. Người đi lại: "moves": [{ "beat", "who", "to", "side"?, "dist"?, "via"?, "facing"? }] (đi thẳng xuyên qua vật có blocks: true bị từ chối, thêm via; đi tới đứng trùng người khác bị từ chối). Vật của riêng cảnh (ly nước, ghế bị kéo): "items": [{ "what" hoặc "id" (vật movable), "at" }]; vật fixed của địa điểm không được dời. Cửa đóng/mở là dữ liệu: "state" của opening trong space (open | closed | ajar, trạng thái khi cảnh mở) và "doors": [{ "id", "state", "beat"? }] trong bảng vị trí (beat = beat có người mở/đóng cửa); người đi qua cửa thì cửa phải mở trong dữ liệu. Máy nào thấy cửa sẽ in cửa ở bên nào của khung, xa hay gần, đóng hay mở. Set-up máy trong design, một trong hai dạng: { "id", "shows", "at", "side"?, "dist"?, "looks" (hướng, id, hoặc nhân vật), "height" ("at eye level"…), "framing"? } hoặc máy qua vai { "id", "shows", "over": "CHAR-A", "shoulder": "left" | "right" (vai của chính người đó), "toward": "CHAR-B" (hoặc id, hướng), "height", "framing"? }; "beat"? = beat có vị trí người mà set-up được tính theo (mặc định 1). KHÔNG viết position/behind (code sinh từ không gian, in vào prompt), KHÔNG viết axis (code tính), KHÔNG viết qua vai bằng chữ trong framing.';

async function stagePlans(slug) {
  const ws = wsOf(slug);
  const brief = join(ws, 'source', 'brief-film.md');
  if (!existsSync(brief)) {
    throw new Stop(10, 'BRIEF', [
      'Chưa có source/brief-film.md (phần riêng của phim trong brief tác giả).',
      `VIỆC CỦA CLAUDE: đọc kịch bản + characters.md rồi viết production-${slug}/source/brief-film.md gồm: cốt truyện ngắn; từng nhân vật với tag @CHAR-… và mẫu diễn xuất riêng; quy tắc dàn cảnh/ghi chú theo cảnh (chỗ kịch bản mâu thuẫn hoặc im lặng thì ghi cách xử lý, đừng bịa). Không ghi luật máy/khung chung cho mọi cảnh (VD "wide cuts for the room, tight cuts for the speaker"): lựa chọn máy, cỡ cảnh, ánh sáng thuộc khối design của từng cảnh (bước STAGING).`,
      'Tham khảo mẫu: examples/selftest/planning/full-plan/ (định dạng một plan hoàn chỉnh).',
      'Xong thì chạy lại: node run-pipeline.mjs ' + slug,
    ]);
  }
  // vị trí nhân vật ở đầu mỗi cảnh (khóa vị trí, skill continuity.mjs): chỉ khi phim ghim positionLock (mẫu production-template ghim sẵn)
  const lockPin = join(ws, 'source', 'position-lock.json');
  const lockRep = join(ws, 'planning', 'position-lock-report.json');
  if (existsSync(lockPin) && Number(readJson(lockPin).positionLock) >= 1 && existsSync(lockRep)) {
    const rep = readJson(lockRep);
    const errs = rep.staging?.fileErrors ?? [];
    if (errs.length) {
      throw new Stop(10, 'STAGING', [
        'source/scene-staging.json không hợp lệ (các bảng vị trí chưa được dùng):', ...errs.slice(0, 15).map((e) => `  - ${e}`),
        `VIỆC CỦA CLAUDE: sửa production-${slug}/source/scene-staging.json theo lỗi trên (định dạng: planning/POSITION-LOCK-REPORT.md), rồi chạy lại: node run-pipeline.mjs ${slug}`,
        ...(existsSync(join(ws, 'source', 'spatial-model.json')) ? [SPATIAL_STAGING_VI] : []),
      ]);
    }
    const miss = rep.missing ?? [];
    if (miss.length) {
      throw new Stop(10, 'STAGING', [
        `${miss.length} cảnh có từ 2 nhân vật trở lên chưa có bảng vị trí đầu cảnh: ${miss.slice(0, 40).join(', ')}${miss.length > 40 ? ` … và ${miss.length - 40} cảnh nữa` : ''}.`,
        'Khóa vị trí: segment nối tiếp segment trước sẽ mở đúng bằng ảnh kết của segment trước (do code), còn segment mở cảnh thì xuất phát từ bảng vị trí này; không để từng tác giả tự đoán ai đứng đâu.',
        `VIỆC CỦA CLAUDE: đọc production-${slug}/planning/POSITION-LOCK-REPORT.md và planning/SCENE-NOTES-REPORT.md (có planning/NAME-MATCHING-REPORT.md thì đọc cả: từ viết thường không còn đưa nhân vật vào cảnh; từ nào thật sự chỉ người đó thì thêm cụm nhiều chữ vào Aliases của characters.md; có planning/JUMP-BEATS-REPORT.md thì đọc cả: beat nào chỉ là ảnh chớp hay nhắc chuyện cũ, không phải bước nhảy thời gian/địa điểm, thì ghi vào source/flash-beats.json TRƯỚC khi viết plan, vì danh sách này đổi skeleton), rồi:`,
        `  1. Ghi vào production-${slug}/source/scene-staging.json một mục cho MỖI cảnh liệt kê ở trên: { "scene": "<id cảnh>", "beat": 1, "origin": "script" | "ai", "quote": "<trích nguyên văn, khi origin=script>", "why": "<kịch bản bỏ ngỏ điều gì, khi origin=ai>", "positions": [ { "who": "<id nhân vật>", "place": "đứng/ngồi ở đâu, so với địa điểm hoặc người khác", "facing": "quay về đâu", "holding": "cầm gì" } ] }; file có dạng { "schema": "scene-staging/1", "scenes": [ ... ] }.`,
        '  2. Kịch bản nêu rõ vị trí thì chép đúng (origin "script", kèm quote). Kịch bản im lặng thì TỰ CHỌN MỘT cách bố trí hợp lý và ghi lý do (origin "ai"): đây là giả định làm việc, sẽ được liệt kê để báo lại người dùng (planning/POSITION-LOCK-REPORT.md và REPORT.md), không phải thứ để mỗi tác giả tự đoán. Cảnh nhảy thời gian/địa điểm giữa chừng mà vị trí đổi: thêm một mục tại beat đó.',
        '  2b. Cảnh có vật ngăn đôi không gian (quầy pass, quầy bar, bàn, cửa, cửa sổ xe): mỗi người ở một bên thì ghi bằng đúng cụm "on the <bên> side of the <vật ngăn>" (VD "on the kitchen side of the pass"), và "facing" nêu người/vật họ nhìn bằng tên, không dùng đại từ; KHÔNG viết "to the right/left of <người>" (không có chủ), dùng "beside"/"next to"/vật cố định. Gate hình học (references/performance.md, "Sides, behind and reverse") đọc đúng các cụm này để biết sau lưng một người là phía nào; thiếu chúng thì gate im lặng.',
        '  2c. Vật nằm yên suốt cảnh (váy trên sàn, thư trên bàn…): liệt kê trong source/prop-persistence.json { "propPersistence": 1, "props": [{ "id": "PROP-X", "scenes": ["<id cảnh>"], "fromBeat"?, "toBeat"? }] } (toBeat khi có người nhặt/dời nó). Mỗi segment được tạo riêng và chỉ cut nào liệt kê vật mới gắn ảnh của nó, nên vật chỉ nêu ở vài cut sẽ biến mất khỏi các cut còn lại; gate bắt buộc mọi cut wide/medium hoặc cut có composition nhắc thảm/sàn phải liệt kê và đặt vị trí vật trong khung (references/performance.md, "Props that stay in place").',
        '  2d. Người đứng cạnh nhau suốt cảnh (hai chị em, mẹ và con đứng sát nhau…): liệt kê trong source/scene-presence.json { "scenePresence": 1, "groups": [{ "who": ["CHAR-A", "CHAR-B"], "scenes": ["<id cảnh>"], "fromBeat"?, "toBeat"? }] } (toBeat khi một người rời đi). Mỗi segment được tạo riêng và chỉ nhân vật được liệt kê trong một cut mới có ảnh reference, nên segment nói về một người sẽ làm người đứng cạnh biến mất (hoặc bị gọi bằng "the woman at her side", không có ảnh) và segment sau người kia đứng một mình; gate bắt buộc segment có một thành viên thì liệt kê đủ cả nhóm trong một cut và nêu đủ trong startState/endState, và mọi cut wide/medium có một thành viên phải liệt kê những người còn lại (references/performance.md, "People who stand together"). Dựa vào bảng vị trí ở bước 1: ai "beside"/"next to" ai suốt cảnh thì thành một nhóm.',
        '  3. Ghi vào source/scene-notes.json những gì kịch bản bỏ ngỏ mà các tác giả dùng chung (hướng đổ/mở của vật, vật còn trong tay, nguy hiểm kéo dài); quyết định làm đổi hành động/vị trí/kết quả của kịch bản thì để người dùng quyết, không tự chốt.',
        ...(existsSync(join(ws, 'source', 'spatial-model.json')) ? [SPATIAL_STAGING_VI] : []),
        'Xong thì chạy lại: node run-pipeline.mjs ' + slug,
      ]);
    }
    // ý đồ đạo diễn cấp cảnh (skill direction.mjs, ghim source/direction.json): mỗi cảnh một khối design ở mục beat 1 của scene-staging.json
    const noDirection = rep.sceneDirectionMissing ?? [];
    if (noDirection.length) {
      throw new Stop(10, 'STAGING', [
        `${noDirection.length} cảnh chưa đủ chỉ đạo hình trong khối design của source/scene-staging.json: ${noDirection.slice(0, 20).map((r) => `${r.scene} (thiếu ${r.missing.join(', ')})`).join('; ')}${noDirection.length > 20 ? ` … và ${noDirection.length - 20} cảnh nữa` : ''}.`,
        'Phim ghim source/scene-direction.json: khối design của mỗi cảnh có thêm dữ liệu mà plan dùng được: turns, setups, strategy, end, và axis khi bảng vị trí đặt từ hai người trở lên. Không có chỉ tiêu nào về số góc máy, cỡ cảnh hay chuyển động.',
        `VIỆC CỦA CLAUDE: đọc kịch bản từng cảnh + planning/POSITION-LOCK-REPORT.md, rồi thêm vào khối "design" của mỗi cảnh trong production-${slug}/source/scene-staging.json: "turns": [ { "beat": <số beat>, "change": "information" | "emotion" | "power" | "relationship", "what": "điều đổi ở beat này" } ] (rỗng nếu cảnh không đổi gì), "axis": "đường nối hai chủ thể chính và phía máy đứng", "setups": [ { "id": "A", "shows": "cho thấy gì", "position": "máy đứng đâu, nhìn về đâu (viết tiếng Anh, chữ này in vào prompt)", "behind": "nền thật sau chủ thể từ vị trí này" } ] (vài set-up thật sự cần), "strategy": "cảnh dựa vào cú rộng, mặt hay chi tiết, vì sao", "end": "hình kết cảnh". Luật: references/performance.md mục "Scene direction". Rồi chạy lại: node run-pipeline.mjs ${slug}`,
        ...(existsSync(join(ws, 'source', 'frame-progression.json')) ? ['  Phim ghim source/frame-progression.json: mỗi cảnh có người thêm vào khối design "closest": { "beat": <beat máy đến gần nhân vật nhất>, "size": "extreme-wide" | "wide" | "medium" | "close" | "extreme-close", "why": "vì sao khoảnh khắc này (ít nhất 4 chữ)" } (cảnh cố ý giữ khoảng cách thì ghi size medium/wide kèm lý do), và tùy chọn "details": [ { "beat", "what": "vật/bàn tay/hành động nhỏ cần thấy cận", "why": "điều nó kể mà khuôn mặt không kể được" } ]. Lấy từ chính cảnh: đỉnh cảm xúc, điểm chuyển biến (turns), điều brief nói nhân vật thể hiện không bằng lời. Code chỉ cảnh báo khi plan quay beat đó rộng hơn mức thiết kế; không đếm, không chặn.'] : []),
      ]);
    }
    const noDesign = rep.designMissing ?? [];
    if (noDesign.length) {
      throw new Stop(10, 'STAGING', [
        `${noDesign.length} cảnh chưa có khối ý đồ (design) trong source/scene-staging.json: ${noDesign.slice(0, 40).join(', ')}${noDesign.length > 40 ? ` … và ${noDesign.length - 40} cảnh nữa` : ''}.`,
        'Phim ghim source/direction.json: mỗi cảnh có MỘT khối ngắn, viết bằng câu (không phải danh mục), để tác giả plan biết cảnh này phục vụ điều gì. Khối không in vào prompt; plan triển khai nó qua các trường cut.',
        `VIỆC CỦA CLAUDE: đọc kịch bản từng cảnh + planning/POSITION-LOCK-REPORT.md, rồi thêm vào mục beat 1 của mỗi cảnh trong production-${slug}/source/scene-staging.json trường "design": { "audience": "khán giả cần hiểu, cảm thấy, chờ điều gì", "reveal": "chi tiết/hành động/phản ứng nào phải thấy, thứ tự hé lộ, ai thấy trước", "space": "khoảng cách, vị trí, chuyển động thể hiện quan hệ và chuyển thế (ai chiếm không gian, ai bị đẩy ra)", "camera": "chiến lược khung, máy, điểm cắt kèm chức năng; 'giữ tĩnh vì…' là lựa chọn hợp lệ", "light": "nguồn và hướng sáng trong không gian này, vùng tối, người tách khỏi nền thế nào; ghi rõ khi giờ của cảnh khác trạng thái sáng của ảnh LOC", "setting": "(tùy chọn) trạng thái sử dụng riêng của cảnh này: thứ đang dùng, việc dang dở", "tempo": "(tùy chọn) cảnh nhảy/biểu diễn: nhịp chuyển động nhìn thấy để người dựng chọn nhạc" }. Cảnh không có nhân vật: một mục chỉ có "design" và "positions": [].`,
        '  Luật: chỉ dùng sự kiện có trong beat; được chọn bố trí, khoảng cách, khung, máy và diễn xuất hình thể để thể hiện sự kiện đó; KHÔNG thêm biến cố, thoại, nhân vật hay đổi kết quả. Không đặt mặc định chung cho mọi cảnh (VD "tight cuts for the speaker"), không bắt thêm chuyển động/góc khi cảnh không cần. Thẻ @CHAR-/@LOC-/@PROP- trong khối phải có thật trong cảnh. Khối là giả định của AI, được liệt kê trong REPORT.md cho người dùng duyệt. Luật đầy đủ: production/…/references/performance.md mục "Scene design". _show-full in bố cục địa điểm (LOCATION_LAYOUT, mốc, trạng thái sáng của ảnh) để dùng đúng chữ.',
        'Xong thì chạy lại: node run-pipeline.mjs ' + slug,
      ]);
    }
  }
  // stage TIMING (source/beat-timing.json, tools/beat-timing.mjs, skill beattiming.mjs): after STAGING and before any plan, the AI decides the rhythm of every scene the pin covers;
  // the skeleton of those scenes is scheduled from it on the next run (stagePrepare reseeds every time), never fused by name
  if (existsSync(join(ws, 'source', 'beat-timing.json'))) {
    const bt = runTool(ws, 'beat-timing.mjs', ['check']);
    if (bt.code === 1) {
      runTool(ws, 'beat-timing.mjs', ['worklist']);
      throw new Stop(10, 'TIMING', [
        'Nhịp diễn của cảnh chưa được quyết (source/beat-timing.json): skeleton cut/segment của các cảnh này đang là bản tạm, chưa viết plan được.',
        tail(bt.out, 20),
        `VIỆC CỦA CLAUDE: đọc production-${slug}/planning/BEAT-TIMING-WORKLIST.md (luật + từng cảnh: các beat nguyên văn, ghi chú và từ chỉ thời gian của kịch bản, bảng vị trí, design: reveal/turns/closest/details, các cặp bắt buộc có link) rồi ghi vào production-${slug}/source/beat-timing.json, trong "timing": { "<cảnh>": { "beats": { "<k>": { "quote": "vài chữ đầu của beat, nguyên văn", "seconds": <giây trên hình>, "why": "một câu" } }, "links": [ { "from": k, "to": k + 1, "start": "with" | <giây> | "after", "pause"?: <giây>, "why": "một câu" } ], "breaks"?: [k] } }.`,
        '  - MỌI beat hành động có seconds theo nội dung của nó: việc nối tiếp cộng dồn, việc nhiều người làm cùng lúc chồng lên nhau, đi lại theo quãng đường thật, kết quả phải đủ lâu để khán giả đọc được. KHÔNG dùng một số cố định cho mỗi dòng.',
        '  - MỌI cặp câu thoại (mọi kênh) – hành động liền nhau có link: "with" (cùng lúc), số giây t (câu bắt đầu t giây sau khi hành động bắt đầu: câu thuộc việc cuối của chuỗi; hoặc hành động chen giữa câu), "after" + pause (chờ xong, cộng khoảng lặng có chức năng). Không mặc định "luôn cùng lúc" hay "luôn chờ"; người nói có thể là người bị tác động.',
        '  - breaks: beat muốn mở segment mới (chỉ ở chỗ beat trước đã xong). Một chuỗi with/số phải vừa một segment; không vừa thì cho chồng lấn hơn hoặc đổi một link thành "after".',
        '  - Phim dài: chia theo cảnh cho nhiều agent, mỗi agent trả về khối timing của cảnh mình; điều phối gộp vào một file.',
        `Kiểm: node tools/beat-timing.mjs check (chạy trong production-${slug}/). Xong thì chạy lại: node run-pipeline.mjs ${slug}`,
      ]);
    }
  }
  runTool(ws, 'pipeline.mjs', ['brief']); // (re)generate planning/AUTHOR-BRIEF.md from the skill's rules + brief-film.md
  const ps = runTool(ws, 'plan-status.mjs', ['--json']);
  const st = JSON.parse(ps.out);
  if (st.complete) return st;
  const lines = [`Plan sáng tạo: ${st.planned}/${st.total} segment đã có (${st.files} file trong planning/full-plan/).`];
  for (const p of st.problems) lines.push(`  LỖI ${p.file}: ${p.problem}`);
  if (st.runs.length) {
    lines.push('  Còn thiếu (cảnh · khoảng allIndex · số segment):');
    for (const r of st.runs.slice(0, 40)) lines.push(`    ${r.scene}  ${r.from}-${r.to}  (${r.count})`);
    if (st.runs.length > 40) lines.push(`    … và ${st.runs.length - 40} đoạn nữa`);
  }
  lines.push(`VIỆC CỦA CLAUDE: đọc production-${slug}/planning/AUTHOR-BRIEF.md (luật tác giả, ĐỌC KỸ) rồi viết plan cho các segment còn thiếu: mỗi cảnh một file production-${slug}/planning/full-plan/sc-<SCENE>.mjs.`,
    '  - xem segment: node tools/_show-full.mjs <từ> <đến> ; kiểm từng file: node tools/build-full-video-prompts.mjs --check planning/full-plan/<file>.mjs (chạy trong production-' + slug + '/)',
    '  - phim dài (hơn ~60 segment): làm CẢNH ĐẦU một mình (pilot) để rút bài học gate, rồi chia các cảnh còn lại cho nhiều agent song song (5–8 agent/đợt). MỖI agent một bản sao riêng: node run-pipeline.mjs ' + slug + ' --author-copy <tên-agent> (agent viết + kiểm file trong work/' + slug + '-<tên-agent>/production-' + slug + '/), xong gộp về: node run-pipeline.mjs ' + slug + ' --merge-author <tên-agent>. Lý do: --check nạp MỌI file plan nên một file lỗi cú pháp làm hỏng lệnh kiểm của mọi người.',
    'Xong thì chạy lại: node run-pipeline.mjs ' + slug);
  throw new Stop(10, 'PLANS', lines);
}

function readManifest(ws) { const p = join(ws, 'video-full', 'batch-manifest.json'); return existsSync(p) ? readJson(p) : null; }

function failureLines(ws, manifest, build) {
  const lines = [];
  if (manifest) {
    const bad = manifest.segments.filter((s) => s.validation !== 'PASS');
    const byGate = new Map();
    for (const s of bad) for (const g of s.failedGates) { if (!byGate.has(g.gate)) byGate.set(g.gate, []); byGate.get(g.gate).push(g.detail); }
    lines.push(`${manifest.passCount}/${manifest.canonicalCount} segment qua gate; ${bad.length} segment BỊ TỪ CHỐI. Chi tiết đầy đủ: video-full/blockers-report.md`);
    for (const [gate, list] of [...byGate].slice(0, 12)) lines.push(`  [${gate}] ${list.length} mục, ví dụ: ${clip(list[0], 230)}`);
    if (byGate.size > 12) lines.push(`  … và ${byGate.size - 12} gate khác`);
    const g = readJson(join(ws, 'video-full', 'validation.json')).globalFailures ?? [];
    for (const x of g.slice(0, 6)) lines.push(`  [${x.gate}] (không thuộc segment nào) ${clip(x.detail, 200)}`);
  } else lines.push(tail(build.out, 25));
  return lines;
}

// R3 (source/script-presence.json): the script-presence failures of the last build, each with its segment, beat, person and action, and how to fix them without dodging the gate
function scriptPresenceFix(ws) {
  const f = join(ws, 'planning', 'script-presence.json');
  if (!existsSync(join(ws, 'source', 'script-presence.json')) || !existsSync(f)) return [];
  const errs = readJson(f).errors ?? [];
  if (!errs.length) return [];
  return [
    `Người kịch bản đặt làm chủ ngữ hành động nhưng segment mất họ hoặc mất hành động (R3, ${errs.length} lỗi; đủ ở planning/SCRIPT-PRESENCE.md):`,
    ...errs.slice(0, 20).map((e) => `  - ${clip(e, 420)}`), ...(errs.length > 20 ? [`  … và ${errs.length - 20} lỗi nữa`] : []),
    '  Cách sửa: liệt kê người đó trong characters của cut chứa beat được nêu (kèm performance; partial: true khi chỉ thấy một phần) và viết hành động của họ, có tag, trong action của cut đó. Không chỉ định cỡ cảnh, góc máy hay thời điểm cắt để sửa lỗi này. KHÔNG xóa hành động, KHÔNG thay tag bằng cụm chức danh, KHÔNG ghi "off frame" để qua gate. Segment đã đủ 7 ảnh: bỏ một ảnh đạo cụ không cần, hoặc (hành động không chạm ai trên hình) ghi offFrame: [{ who, beat, why }] ở segment; mục đó được liệt kê để chủ dự án duyệt. Gate không gian từ chối vì người đó chưa có chỗ trong cảnh: đặt họ vào source/scene-staging.json trước.',
  ];
}

async function stageFinish(slug, st) {
  const ws = wsOf(slug);
  const build = () => runTool(ws, 'build-full-video-prompts.mjs');
  const fixStop = (title, extra) => new Stop(10, 'FIX', [title, ...extra, ...scriptPresenceFix(ws), `VIỆC CỦA CLAUDE: sửa plan trong production-${slug}/planning/full-plan/ (đúng file/segment được nêu; kiểm từng file bằng node tools/build-full-video-prompts.mjs --check planning/full-plan/<file>.mjs), KHÔNG nới gate, KHÔNG sửa engine. Gate không gian báo một người chưa được đặt trong cảnh thì thêm họ vào bảng vị trí của cảnh đó trong production-${slug}/source/scene-staging.json (positions, đúng định dạng planning/POSITION-LOCK-REPORT.md), rồi sửa plan. Xong thì chạy lại: node run-pipeline.mjs ${slug}`]);

  let b = build();
  let m = readManifest(ws);
  if (b.code === 2 && !m) throw fixStop('Build bị chặn (BLOCKERS):', [tail(b.out, 25)]);
  if (!m || !m.complete) throw fixStop('Build xong nhưng chưa đủ segment qua gate:', failureLines(ws, m, b));

  const audits = [['audit-wardrobe-voice.mjs', []], ['regression-prompt-format.mjs', []], ['verify-all-video-prompts.mjs', []], ['build-input.mjs', ['--audit']]];
  for (const [script, args] of audits) {
    const a = runTool(ws, script, args);
    if (a.code !== 0) throw fixStop(`Audit ${script} không qua:`, [tail(a.out, 30)]);
  }
  // R4 (2026-11-13): who is on screen vs who has a reference (tools/cast-check.mjs). REPORT ONLY: never stops the run; REPORT.md lists what it found
  if (!existsSync(join(ws, 'tools', 'cast-check.mjs'))) cpSync(join(TEMPLATE, 'tools', 'cast-check.mjs'), join(ws, 'tools', 'cast-check.mjs'));
  const cc = runTool(ws, 'cast-check.mjs', ['--json']);
  st.castCheck = cc.code === 0 ? (() => { try { return JSON.parse(cc.out.trim().split('\n').pop()); } catch { return { error: tail(cc.out, 3) }; } })() : { error: tail(cc.out, 5) };
  // decisive images (source/beat-timing.json, tools/decisive-image.mjs): a soft check, never a gate. A scene whose turn or detail is not seen goes back to its plan author (FIX),
  // at most 3 rounds per scene; after that the run goes on and REPORT.md lists what is left ("Ngoại lệ")
  const dj = join(ws, 'planning', 'decisive-image.json');
  st.softExceptions = [];
  if (existsSync(dj)) {
    const warns = readJson(dj).warnings ?? [];
    st.softRounds ??= {};
    const scenes = [...new Set(warns.map((w) => w.scene))];
    const again = scenes.filter((s) => (st.softRounds[s] ?? 0) < 3);
    st.softExceptions = warns.filter((w) => !again.includes(w.scene));
    if (again.length) {
      for (const s of again) st.softRounds[s] = (st.softRounds[s] ?? 0) + 1;
      throw fixStop(`Kiểm mềm hình ảnh quyết định (không phải gate; vòng ${again.map((s) => `${s} ${st.softRounds[s]}/3`).join(', ')}): turn/detail trong design của cảnh chưa được thấy rõ trên hình.`, [
        ...warns.filter((w) => again.includes(w.scene)).slice(0, 20).map((w) => `  - ${clip(w.message, 330)}`),
        '  Trả lời hợp lệ: sửa plan (cho thấy người làm và thứ quyết định trong cut đó hoặc cut liền kề), hoặc ghi vào note của cut đó "the <thứ> is seen in cut N" với cut N trong cùng segment thật sự thấy nó (bộ kiểm đọc lại cut N); cảnh báo cỡ cảnh thì quay cận hơn hoặc sửa design.closest/details nếu cảnh cố ý giữ khoảng cách. Note suông không qua. Sau 3 vòng phần còn lại được ghi vào REPORT.md (Ngoại lệ) và pipeline đi tiếp.',
      ]);
    }
  }
  // voice-overlay.xlsx carries ElevenLabs v3/v4 emotion tags: the model writes source/voice-tags.json (tools/voice-tags.mjs has the rules); --no-voice-tags keeps plain lines
  if (!has('--no-voice-tags')) {
    const vt = runTool(ws, 'voice-tags.mjs', ['check']);
    if (vt.code !== 0) {
      runTool(ws, 'voice-tags.mjs', ['worklist']);
      throw new Stop(10, 'VOICETAGS', [
        'Mỗi dòng của voice-overlay.xlsx cần tag cảm xúc/giọng đọc cho ElevenLabs Eleven v3/v4 (VD [cold, whispering] câu thoại) để tạo giọng có cảm xúc. Chưa có hoặc chưa hợp lệ:',
        tail(vt.out, 30),
        `VIỆC CỦA CLAUDE: đọc production-${slug}/planning/VOICE-TAGS-WORKLIST.md (luật + từng dòng kèm ngữ cảnh, ghi chú của kịch bản, dòng trước/sau), rồi ghi production-${slug}/source/voice-tags.json: { "schema": "voice-tags/1", "lines": [ { "segment": "E01-43", "n": 1, "tagged": "[cold, whispering] câu thoại nguyên văn" }, … ] } — MỘT mục cho mỗi dòng (segment + n như worklist ghi). Chữ của câu thoại KHÔNG được đổi (bỏ tag đi phải ra đúng câu gốc). Kiểm riêng: node tools/voice-tags.mjs check (chạy trong production-${slug}/). Muốn bỏ qua (giữ dòng thuần): chạy với --no-voice-tags.`,
      ]);
    }
    const xo = runTool(ws, 'export-xlsx.mjs', ['voice-overlay']);
    if (xo.code !== 0) throw new Stop(1, 'EXPORT', ['export-xlsx voice-overlay (kèm tag) thất bại:', tail(xo.out, 15)]);
  }
  // all-video-prompts.xlsx carries a Vietnamese summary of every segment (column between Reference IDs and the character-id note): the model writes source/segment-summaries-vi.json (tools/segment-summaries.mjs has the rules); --no-summaries leaves the column out
  if (!has('--no-summaries')) {
    // a workspace made before this stage existed has the old delivery tool: bring the two tools it needs from the template
    if (!existsSync(join(ws, 'tools', 'segment-summaries.mjs'))) for (const f of ['segment-summaries.mjs', 'deliver-output.mjs']) cpSync(join(TEMPLATE, 'tools', f), join(ws, 'tools', f));
    const sm =runTool(ws, 'segment-summaries.mjs', ['check']);
    if (sm.code !== 0) {
      runTool(ws, 'segment-summaries.mjs', ['worklist']);
      throw new Stop(10, 'SUMMARIES', [
        'Mỗi segment cần một đoạn tóm tắt bằng tiếng Việt cho cột "Tóm tắt segment (tiếng Việt)" của all-video-prompts.xlsx (nằm giữa cột Reference IDs và cột Chú thích ID nhân vật), gồm cả thoại, thoại nội tâm và lời dẫn của segment. Chưa có hoặc chưa hợp lệ:',
        tail(sm.out, 30),
        `VIỆC CỦA CLAUDE: đọc production-${slug}/planning/SEGMENT-SUMMARIES-WORKLIST.md (luật + từng segment kèm các beat của kịch bản nó phủ, dòng thoại nào phải trích, dòng nào cần nhãn), rồi ghi production-${slug}/source/segment-summaries-vi.json: { "schema": "segment-summaries-vi/1", "summaries": { "E01-01": "tóm tắt tiếng Việt, 1–4 câu, thoại đặt trong “…”", … } } — MỘT mục cho mỗi segment (id như worklist ghi). Mỗi câu thoại/nội tâm/lời dẫn nằm trong “…”; thoại nội tâm thêm (thoại nội tâm), lời dẫn/voice-over thêm (lời dẫn), giọng ngoài hình thêm (ngoài hình), giọng điện thoại thêm (qua điện thoại). Không dùng ID (@CHAR-…). Phim dài (hơn ~60 segment): chia cho nhiều agent, mỗi agent ghi một file riêng production-${slug}/source/segment-summaries-vi/<cảnh>.json cùng dạng (các file được gộp). Kiểm riêng: node tools/segment-summaries.mjs check (chạy trong production-${slug}/). Muốn bỏ qua cột này: chạy với --no-summaries.`,
      ]);
    }
  }
  const xr = runTool(ws, 'export-xlsx.mjs', ['reference']);
  if (xr.code !== 0) throw new Stop(1, 'EXPORT', ['export-xlsx reference thất bại:', tail(xr.out, 15), 'Kiểm tra Python + openpyxl (node setup-check.mjs).']);
  const xv = runTool(ws, 'export-xlsx.mjs', ['verify', 'all']);
  if (xv.code !== 0) throw fixStop('export-xlsx verify all không qua:', [tail(xv.out, 20)]);
  // the six files
  const out = join(OUTPUT, slug);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  // the assets with every character id delivered as CHAR-<NAME>-<n> (source/reference-id-aliases.json) and a note column in the two prompt workbooks
  const dl = runTool(ws, 'deliver-output.mjs', [out, ...(has('--no-summaries') ? ['--no-summaries'] : [])]);
  if (dl.code !== 0) { rmSync(out, { recursive: true, force: true }); throw new Stop(1, 'EXPORT', ['deliver-output thất bại:', tail(dl.out, 20)]); }
  const v = verifyOutput(ws, out, m);
  if (v.length) { rmSync(out, { recursive: true, force: true }); throw new Stop(1, 'VERIFY', ['Bộ 6 file không qua kiểm tra, đã xóa output/' + slug + ':', ...v.map((x) => `  - ${x}`)]); }
  st.done = { at: new Date().toISOString(), segments: m.canonicalCount, durationSeconds: m.durationReport ? Math.round(m.durationReport.perSegment.reduce((a, x) => a + x.duration, 0) * 10) / 10 : null };
  writeReport(slug, st, m, out);
  return { out, m };
}

/** the six files exist, are not empty and agree with each other and with the build */
export function verifyOutput(ws, out, manifest) {
  const bad = [];
  const names = existsSync(out) ? readdirSync(out).sort() : [];
  if (JSON.stringify(names) !== JSON.stringify([...SIX].sort())) bad.push(`thư mục phải có đúng 6 file, hiện có: ${names.join(', ') || '(trống)'}`);
  for (const n of SIX) if (!existsSync(join(out, n)) || statSync(join(out, n)).size === 0) bad.push(`${n} thiếu hoặc rỗng`);
  if (bad.length) return bad;
  const N = manifest.canonicalCount;
  const lines = readFileSync(join(out, 'FINAL_VIDEO_PROMPTS.txt'), 'utf8').replace(/\n$/, '').split('\n');
  if (lines.length !== N) bad.push(`FINAL_VIDEO_PROMPTS.txt có ${lines.length} dòng, phim có ${N} segment`);
  if (lines.some((l) => !l.trim())) bad.push('FINAL_VIDEO_PROMPTS.txt có dòng trống');
  if (lines.some((l, k) => !l.startsWith(`${k + 1}. `))) bad.push('FINAL_VIDEO_PROMPTS.txt: có prompt không bắt đầu bằng số thứ tự của nó ("1. ", "2. " …)');
  const rd = (f) => { const r = spawnSync(PY, [join(ws, 'tools', 'xlsx_io.py'), 'read', join(out, f)], { encoding: 'utf8', maxBuffer: 1 << 29 }); return r.status === 0 ? JSON.parse(r.stdout) : null; };
  const vp = rd('all-video-prompts.xlsx');
  if (!vp) bad.push('all-video-prompts.xlsx không mở được');
  else {
    if (vp.maxRow !== N + 1) bad.push(`all-video-prompts.xlsx có ${vp.maxRow - 1} dòng dữ liệu, cần ${N}`);
    else if (!lines.every((l, k) => vp.rows[k + 1][1].v === l)) bad.push('all-video-prompts.xlsx: có ô prompt khác dòng tương ứng của FINAL_VIDEO_PROMPTS.txt');
    const head = vp.rows[0].map((c) => c.v);
    // a film pinned with source/segment-length.json carries the clip's whole seconds right after Reference IDs
    const inputFile = join(ws, 'video-full', 'input.json');
    const dur = existsSync(inputFile) && readJson(inputFile).segmentLength ? 1 : 0;
    const wantHead = ['STT segment', 'Nội dung prompt của segment', 'Reference IDs', ...(dur ? ['Thời lượng (giây)'] : []), ...(has('--no-summaries') ? [] : ['Tóm tắt segment (tiếng Việt)']), 'Chú thích ID nhân vật'];
    if (JSON.stringify(head) !== JSON.stringify(wantHead)) bad.push(`all-video-prompts.xlsx: cột phải là ${wantHead.join(' | ')}; hiện là ${head.join(' | ')}`);
    else if (!has('--no-summaries') && vp.rows.slice(1).some((r) => !String(r[3 + dur]?.v ?? '').trim())) bad.push('all-video-prompts.xlsx: có segment không có tóm tắt tiếng Việt (stage SUMMARIES)');
    if (dur && vp.rows.slice(1).some((r) => !Number.isInteger(r[3]?.v) || !String(r[1]?.v ?? '').includes(`Requested duration: ${r[3]?.v} seconds.`))) bad.push('all-video-prompts.xlsx: có dòng mà cột Thời lượng (giây) không khớp "Requested duration" của prompt');
  }
  const rp = rd('reference-prompts.xlsx');
  const rtxt = readFileSync(join(out, 'reference-prompts.txt'), 'utf8').replace(/\n$/, '').split('\n').filter(Boolean);
  const ids = readFileSync(join(out, 'reference-id-list.txt'), 'utf8').split('\n').map((x) => x.trim()).filter(Boolean);
  if (!rp) bad.push('reference-prompts.xlsx không mở được');
  else if (rp.maxRow - 1 !== rtxt.length) bad.push(`reference-prompts.xlsx có ${rp.maxRow - 1} dòng, reference-prompts.txt có ${rtxt.length}`);
  if (rtxt.some((l, k) => !l.startsWith(`${k + 1}. `))) bad.push('reference-prompts.txt: có prompt không bắt đầu bằng số thứ tự của nó (cùng số với reference-id-list.txt)');
  if (ids.length !== rtxt.length) bad.push(`reference-id-list.txt có ${ids.length} id, reference-prompts.txt có ${rtxt.length} prompt`);
  const vo = rd('voice-overlay.xlsx');
  if (!vo) bad.push('voice-overlay.xlsx không mở được');
  else if (JSON.stringify(vo.rows[0].map((c) => c.v).slice(0, 2)) !== JSON.stringify(['ID segment', 'Nội dung thoại tạo ngoài']) || ![2, 7].includes(vo.rows[0].length) || (existsSync(join(ws, 'source', 'voice-overlay-timing.json')) && vo.rows[0].length !== 7)) bad.push('voice-overlay.xlsx: sai tiêu đề cột (2 cột, hoặc 7 cột khi phim ghim source/voice-overlay-timing.json)');
  else if (!has('--no-voice-tags') && vo.rows.slice(1).some((r) => !/^\[[^\]]+\] \S/.test(String(r[1]?.v ?? '')))) bad.push('voice-overlay.xlsx: có dòng không bắt đầu bằng tag cảm xúc [..] (stage VOICETAGS)');
  if (lines.some((l) => /@Image\d/.test(l))) bad.push('FINAL_VIDEO_PROMPTS.txt có @ImageN: nhánh Omni dùng thẻ @CHAR-/@LOC-/@PROP-, không dùng công thức @ImageN của Seedance');
  if (lines.some((l) => !l.includes('REFERENCE BINDING') || !/(?<![A-Za-z0-9-])@?(?:CHAR|LOC|PROP)-[A-Z0-9-]+/.test(l))) bad.push('FINAL_VIDEO_PROMPTS.txt: có dòng không có khối REFERENCE BINDING (omni-prompt/4) hoặc REFERENCES (omni-prompt/5) hoặc không có thẻ @CHAR-/@LOC-/@PROP-');
  return bad;
}

function writeReport(slug, st, m, out) {
  const ws = wsOf(slug);
  const doc = readJson(join(ws, 'source', 'normalized-input.json'));
  const rr = doc.readerReport;
  const by = {};
  for (const s of rr.skipped) by[s.reason] = (by[s.reason] ?? 0) + s.lines;
  const refIds = readFileSync(join(out, 'reference-id-list.txt'), 'utf8').split('\n').filter(Boolean);
  const voiceRows = (() => { try { return readJson(join(ws, 'video-full', 'voice-overlay.json')).rows.length; } catch { return null; } })();
  const L = [];
  L.push(`# Báo cáo chạy pipeline — ${st.title}`, '',
    `- Thư mục kết quả: \`output/${slug}/\` (6 file). Thư mục làm việc: \`production-${slug}/\`. Input đã dùng: \`input-${slug}/\` (bản gốc trong \`original/\`).`,
    `- File gốc: kịch bản \`${st.sources.script.name}\`, nhân vật \`${st.sources.characters.name}\`.`,
    `- Ngôn ngữ kịch bản: ${st.language?.script ?? '?'}${st.keepLanguage ? ' (giữ nguyên theo yêu cầu)' : ''}.`,
    `- Đọc input: ${doc.stats.episodes} tập · ${doc.stats.scenes} cảnh · ${doc.stats.beats} beat · ${doc.stats.lines + doc.stats.voiceBeats} lượt thoại/giọng · ${doc.characters.length} nhân vật; dòng bị bỏ qua có chủ đích: ${JSON.stringify(by)} (chi tiết: \`production-${slug}/source/normalized-input.json\` → readerReport).`,
    `- Kết quả: ${m.canonicalCount} segment, ${m.passCount} qua đủ ${m.passCount ? '25' : '?'} gate; tổng thời lượng sinh ${st.done.durationSeconds ?? '?'} giây.`,
    `- Tham chiếu cần tạo ảnh: ${refIds.length} (xem \`reference-id-list.txt\`, \`reference-prompts.txt\`). Chưa có ảnh nào; prompt vẫn đầy đủ.`,
    `- Thoại làm ngoài hình (voice-overlay): ${voiceRows ?? '?'} dòng${has('--no-voice-tags') ? '' : ', mỗi dòng có tag cảm xúc ElevenLabs v3/v4 (source/voice-tags.json)'}.`,
    has('--no-summaries') ? '- Cột tóm tắt tiếng Việt của all-video-prompts.xlsx: không có (chạy với --no-summaries).' : `- Cột "Tóm tắt segment (tiếng Việt)" của all-video-prompts.xlsx (giữa Reference IDs và Chú thích ID nhân vật): ${m.canonicalCount} segment, mỗi segment tóm tắt cả thoại/thoại nội tâm/lời dẫn (source/segment-summaries-vi.json).`,
    '');
  {
    // R1 / R2 / R4 (2026-11-13): who is on screen and who has a reference image
    const roles = doc.speakerReport.namedRoles ?? [];
    const orig = (() => { try { const p = join(inputOf(slug), 'original', st.sources.characters.name); return existsSync(p) ? readFileSync(p, 'utf8') : null; } catch { return null; } })();
    const added = orig == null ? [] : doc.characters.filter((c) => !orig.includes(c.id) && !orig.toUpperCase().includes(String(c.name).toUpperCase()));
    L.push('## Nhân vật và ảnh tham chiếu', '');
    if (added.length) {
      L.push(`- **Nhân vật có trong \`input-${slug}/characters.md\` nhưng không có trong file gốc (pipeline đã thêm ở bước SPEAKERS hoặc trước đó; cần người dùng duyệt ngoại hình):** ${added.map((c) => `\`${c.id}\` ${c.name}${c.age ? ` (${c.age})` : ''}`).join(', ')}.`);
    }
    const waived = roles.filter((r) => r.status === 'waived');
    const optional = roles.filter((r) => r.status === 'optional');
    if (waived.length) L.push(`- Tên xuất hiện nhưng được ghi là không phải nhân vật (\`source/named-roles.json\`): ${waived.map((r) => `${r.label} — ${r.why}`).join('; ')}.`);
    if (optional.length) L.push(`- Người có tên chỉ xuất hiện một cảnh, không thoại, không được nhắc ở cảnh khác (không bắt buộc có ảnh): ${optional.map((r) => `${r.label} (${r.presentScenes.join(', ')})`).join('; ')}.`);
    if (!added.length && !waived.length && !optional.length) L.push('- Mọi người có tên xuất hiện trên hình đều có trong characters.md.');
    if (doc.sceneMetadata) L.push(`- Dòng "Characters:" của ${doc.stats.castLines} cảnh được đọc thành cast của cảnh, ${doc.stats.sceneNotes} ghi chú của biên kịch (End Hook…) thành dữ liệu cảnh; không cái nào thành beat (\`source/scene-metadata.json\`).`);
    const c = st.castCheck;
    if (c && !c.error) {
      L.push(`- Đối chiếu kịch bản ↔ cast cảnh ↔ plan ↔ prompt (\`planning/CAST-CHECK.md\`, chỉ báo cáo): **${c['NO-IMAGE']}** lượt người có tên trên hình chưa có ảnh · **${c['NO-TAG']}** lượt nhân vật có ảnh, kịch bản đặt vào segment nhưng prompt không gắn tag · ${c.MISMATCH} lượt plan ≠ prompt · ${c['OFF-FRAME']} lượt đã ghi off frame.`);
      try {
        const r = readJson(join(ws, 'planning', 'cast-check.json'));
        const rows = r.findings.filter((f) => f.kind === 'NO-IMAGE' || f.kind === 'NO-TAG' || f.kind === 'MISMATCH');
        for (const f of rows.slice(0, 60)) L.push(`  - ${f.kind} · STT ${f.pos} (${f.seg}, ${f.scene}) · ${f.who} · ${clip(String(f.evidence), 150)}`);
        if (rows.length > 60) L.push(`  - … và ${rows.length - 60} dòng nữa trong planning/CAST-CHECK.md`);
      } catch { /* the counts above stand */ }
    } else if (c?.error) L.push(`- Đối chiếu nhân vật ↔ ảnh không chạy được: ${c.error}`);
    // R3 (source/script-presence.json): the gate passed (the run is DONE), so what is left is what a person decides
    const spf = join(ws, 'planning', 'script-presence.json');
    if (existsSync(join(ws, 'source', 'script-presence.json')) && existsSync(spf)) {
      const sp = readJson(spf);
      const strong = sp.reviews.filter((x) => x.kind !== 'VERB-NOT-FOUND');
      L.push(`- Người kịch bản đặt làm chủ ngữ hành động (R3, gate \`script-presence\`, \`planning/SCRIPT-PRESENCE.md\`): ${sp.hits.length} lượt đã đối chiếu, ${sp.errors.length} lỗi còn lại; **${strong.length}** mục cần người duyệt (ngoài khung khi là chủ ngữ, hoặc ngoài danh sách ảnh ở giới hạn 7 ảnh); ${sp.reviews.length - strong.length} tín hiệu yếu (động từ được diễn đạt lại, chỉ để tra).`);
      for (const x of strong.slice(0, 40)) L.push(`  - ${x.kind} · ${x.seg} · ${clip(x.text, 220)}`);
    }
  }
  L.push('', '## Cảnh báo của bộ đọc', '');
  // segments whose character image is an OUTFIT variant: the prompt and the Reference IDs column name the base character (@CHAR-X), the variant image is only in video-full/NNN/attachment-map.txt
  const outfitIds = new Set(readJson(join(ws, 'video-full', 'input.json')).characters.flatMap((c) => (c.outfits ?? []).map((o) => o.id)));
  const outfitSegs = new Map();
  for (const d of readdirSync(join(ws, 'video-full')).filter((x) => /^\d+$/.test(x)).sort()) {
    const sj = join(ws, 'video-full', d, 'source.json');
    if (!existsSync(sj)) continue;
    const src = readJson(sj);
    for (const at of src.attachments) if (at.kind === 'character' && outfitIds.has(at.id)) { if (!outfitSegs.has(at.id)) outfitSegs.set(at.id, []); outfitSegs.get(at.id).push(Number(d)); }
  }
  const ranges = (nums) => { const out = []; for (const n of nums) { const l = out[out.length - 1]; if (l && l[1] + 1 === n) l[1] = n; else out.push([n, n]); } return out.map(([x, y]) => (x === y ? `${x}` : `${x}-${y}`)).join(', '); };
  if (outfitSegs.size) {
    const delivered = (() => { try { return readJson(join(ws, 'source', 'reference-id-aliases.json')).aliases; } catch { return {}; } })();
    L.push('', '## Segment dùng ảnh outfit (khác ảnh gốc của nhân vật)', '', 'Ở các segment này prompt và cột Reference IDs của all-video-prompts.xlsx gọi và ghi đúng ID của ảnh outfit, không phải ảnh gốc của nhân vật. Bộ 6 file ghi ID giao `CHAR-<TÊN>-<số>`; trong ngoặc là mã nội bộ của pipeline (chi tiết từng segment: `video-full/<STT>/attachment-map.txt`).', '');
    for (const [id, nums] of outfitSegs) L.push(`- \`${delivered[id] ?? id}\` (${id}): STT ${ranges(nums)}`);
  }
  {
    // khóa vị trí: các bảng vị trí do AI chọn (kịch bản im lặng) và những mở đầu bị thay bằng ảnh kết của segment trước, cho người dùng duyệt
    const lr = join(ws, 'planning', 'position-lock-report.json');
    if (existsSync(lr)) {
      const rep = readJson(lr);
      const ai = (() => { try { return readJson(join(ws, 'source', 'scene-staging.json')).scenes.filter((e) => e.origin === 'ai'); } catch { return []; } })();
      L.push('', '## Vị trí nhân vật (khóa vị trí)', '', rep.lock?.carried != null
        ? `- Khóa vị trí BẬT: ${rep.lock.carried}/${rep.lock.segments} segment mở đúng bằng ảnh kết của segment trước (${rep.lock.partial} theo từng mệnh đề, ${rep.lock.replaced} mở đầu của tác giả đã bị thay); ${rep.lock.keptOwnOpening} mở cảnh/nhảy/đổi diện mạo riêng; ${rep.lock.keptForSafety} giữ mở đầu của tác giả vì dàn nhân vật không cho phép chép.`
        : '- Khóa vị trí TẮT cho phim này.',
        `- Bảng vị trí: ${rep.staging.sheets} (${rep.staging.script} lấy từ kịch bản, ${rep.staging.ai} do AI chọn vì kịch bản im lặng).`);
      if (ai.length) { L.push('- **AI chọn (giả định, cần người dùng duyệt; sửa trong `source/scene-staging.json` rồi chạy lại):**'); for (const e of ai) L.push(`  - ${e.scene}${e.beat > 1 ? ` (từ beat ${e.beat})` : ''}: ${e.positions.map((p) => `${p.who} ${p.place}${p.facing ? `, quay về ${p.facing}` : ''}`).join('; ')} — ${e.why}`); }
      if (rep.designs != null) {
        const ds = (() => { try { return readJson(join(ws, 'source', 'scene-staging.json')).scenes.filter((e) => e.design); } catch { return []; } })();
        L.push('', '## Ý đồ đạo diễn cấp cảnh (AI chọn, cần người dùng duyệt)', '', `- ${ds.length} khối design trong \`source/scene-staging.json\` (không in vào prompt; plan triển khai qua các trường cut; cut đi khác khối ghi lý do ở \`note\`).`);
        for (const e of ds) L.push(`- ${e.scene}: ${['audience', 'space', 'camera', 'light'].filter((k) => e.design[k]).map((k) => `**${k}** ${clip(e.design[k], 220)}`).join(' · ')}`);
      }
      if (rep.replaced?.length) L.push(`- ${rep.replaced.length} segment bị thay mở đầu (xem planning/POSITION-LOCK-REPORT.md): lời \`blocking\` của chúng được viết theo mở đầu cũ, người điều phối đã/cần đọc lại.`);
    }
  }
  {
    // cỡ cảnh theo cường độ (tools/frame-progression.mjs, ghim source/frame-progression.json): chỗ máy đến gần nhất theo thiết kế, chi tiết cần cận, cảnh báo (không chặn)
    const fj = join(ws, 'planning', 'frame-progression.json');
    if (existsSync(join(ws, 'source', 'frame-progression.json')) && existsSync(fj)) {
      const fp = readJson(fj);
      L.push('', '## Cỡ cảnh theo cường độ cảm xúc (AI chọn, cần người dùng duyệt)', '', '- Bảng cỡ cảnh và cường độ của từng cut, theo từng cảnh: `planning/FRAME-PROGRESSION-REPORT.md`. Cảnh báo không chặn; không đếm góc hay cỡ cảnh.');
      for (const s of fp.scenes) {
        L.push(`- ${s.scene}: máy đến gần nhất ở beat ${s.closest?.beat ?? '?'} (${s.closest?.size ?? 'chưa ghi'})${s.closest?.why ? ` — ${clip(s.closest.why, 200)}` : ''}${s.details?.length ? `; chi tiết cần cận: ${s.details.map((x) => `beat ${x.beat} ${clip(x.what, 60)}`).join(', ')}` : ''}; ${s.warnings.length ? `${s.warnings.length} cảnh báo:` : 'không có cảnh báo.'}`);
        for (const w of s.warnings) L.push(`  - ${w}`);
      }
    }
  }
  if (st.softExceptions?.length) {
    // decisive images (tools/decisive-image.mjs): what three rounds of FIX did not settle; the run went on
    L.push('', '## Ngoại lệ không tự giải được: hình ảnh quyết định (kiểm mềm, sau 3 vòng FIX)', '', '- Các turn/detail trong design của cảnh mà plan vẫn chưa cho thấy rõ (người làm, thứ quyết định, hoặc cỡ cảnh ở beat gần nhất). Prompt vẫn được xuất; nên xem lại khi render thử.');
    for (const w of st.softExceptions) L.push(`  - ${w.scene}: ${clip(w.message, 300)}`);
    L.push('', '## Cảnh báo của bộ đọc', '');
  }
  if (!rr.warnings.length) L.push('Không có.');
  for (const w of rr.warnings) L.push(`- ${w.file}:${w.line} — ${w.message}${w.snippet ? ` — ${clip(w.snippet, 100)}` : ''}`);
  L.push('', '## Chưa được kiểm chứng', '', '- Pipeline kiểm bằng gate và audit xác định; KHÔNG chứng minh Omni Flash render đúng diễn xuất/chữ. Quyết định cuối là bản render thử.', '- Ngoại hình, trang phục, địa điểm kịch bản không nêu là quyết định thiết kế (mục `inferred` trong spec): người dùng nên duyệt trước khi tạo ảnh.', '');
  writeFileSync(join(ws, 'REPORT.md'), `${L.join('\n')}\n`);
}

/* ------------------------------ private copies for parallel plan authors ------------------------------ */

// `--check` loads EVERY plan file of the workspace, so authors working in the same folder break each other's checks (one syntax error stops everyone). Each author gets a
// private copy of the workspace (no video-full, no export, an EMPTY planning/full-plan) with `production/` linked next to it (the tools find the engine at <copy>/../production),
// writes and checks plan files there, and the lead merges the finished files back.
function authorCopy(slug, name) {
  const ws = wsOf(slug);
  if (!loadState(slug)) throw new Stop(2, 'FILES', [`Không có phim "${slug}".`]);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)) throw new Stop(2, 'FILES', ['Tên bản sao chỉ gồm chữ, số, . _ -']);
  const base = join(ROOT, 'work', `${slug}-${name}`);
  if (existsSync(base)) throw new Stop(2, 'FILES', [`work/${slug}-${name}/ đã tồn tại (dùng tên khác, hoặc xóa thư mục đó nếu đã gộp xong).`]);
  mkdirSync(base, { recursive: true });
  const rel = (p) => p.slice(ws.length + 1).replace(/\\/g, '/');
  cpSync(ws, join(base, `production-${slug}`), { recursive: true, filter: (src) => { const r = rel(src); return !(r === 'video-full' || r.startsWith('video-full/') || r === 'export' || r.startsWith('export/') || r.startsWith('planning/full-plan/')); } });
  symlinkSync(join(ROOT, 'production'), join(base, 'production'), 'junction');
  const copy = join(base, `production-${slug}`);
  say(`Bản sao riêng cho tác giả "${name}": ${copy}`,
    '  - viết file plan vào: ' + join(copy, 'planning', 'full-plan'),
    `  - xem segment / kiểm file (chạy trong thư mục bản sao): node tools/_show-full.mjs <từ> <đến> ; node tools/build-full-video-prompts.mjs --check planning/full-plan/<file>.mjs`,
    `  - xong thì gộp về phim: node run-pipeline.mjs ${slug} --merge-author ${name}`);
}

function mergeAuthor(slug, name, overwrite) {
  const copy = join(ROOT, 'work', `${slug}-${name}`, `production-${slug}`);
  if (!existsSync(join(copy, 'planning'))) throw new Stop(2, 'FILES', [`Không có bản sao work/${slug}-${name}/ (tạo bằng --author-copy ${name}).`]);
  const dirs = ['full-plan'];
  const conflicts = []; const plan = [];
  for (const d of dirs) {
    const from = join(copy, 'planning', d);
    if (!existsSync(from)) continue;
    const to = join(wsOf(slug), 'planning', d);
    for (const f of readdirSync(from).filter((x) => x.endsWith('.mjs'))) {
      const dst = join(to, f);
      if (existsSync(dst) && readFileSync(dst, 'utf8') === readFileSync(join(from, f), 'utf8')) continue; // unchanged: nothing to merge
      if (existsSync(dst) && !overwrite) conflicts.push(`${d}/${f}`); else plan.push([join(from, f), dst, `${d}/${f}`]);
    }
  }
  if (conflicts.length) throw new Stop(2, 'FILES', [`Các file đã có và khác nội dung ở production-${slug}/planning/: ${conflicts.join(', ')}`, 'Giữ bản đang có, hoặc chạy lại với --overwrite nếu bản của tác giả mới hơn.']);
  for (const [a, b] of plan) { mkdirSync(dirname(b), { recursive: true }); cpSync(a, b); }
  say(`Đã gộp ${plan.length} file từ bản sao "${name}" vào production-${slug}/planning/: ${plan.map((x) => x[2]).join(', ') || '(không có file nào)'}`, `Tiếp: node run-pipeline.mjs ${slug}`);
}

/* ------------------------------ driver ------------------------------ */

async function advance(slug, fromIntake) {
  const ws = wsOf(slug);
  let st = loadState(slug);
  if (!st) throw new Stop(2, 'FILES', [`Không có phim "${slug}" (production-${slug}/ chưa có run-state.json). Phim hiện có: ${filmsOnDisk().join(', ') || '(chưa có)'}`]);
  console.log(`=== Chạy pipeline: ${st.title}  [${slug}] ===`);
  const note = (stage) => { st.stage = stage; saveState(slug, st); };
  try {
    checkEnvironment();
    await stageLanguage(slug, st);
    note('READER');
    const doc = stageReader(slug, st);
    stageSpeakers(slug, doc);
    note('PREPARE');
    stagePrepare(slug);
    note('PLANS');
    await stagePlans(slug);
    note('FINISH');
    const r = await stageFinish(slug, st);
    note('DONE');
    say('', `STAGE: DONE`, `Xong: ${r.m.canonicalCount} segment, ${(() => { try { const g = readJson(join(ws, 'video-full', 'validation.json')).contentGates; return `${g.filter((x) => x.ok).length}/${g.length}`; } catch { return '25/25'; } })()} gate. Kết quả (đúng 6 file) ở: ${r.out}`, ...SIX.map((n) => `  - ${n}`), `Báo cáo chi tiết: production-${slug}/REPORT.md`, 'Còn việc của người dùng: tạo ảnh reference theo reference-prompts.txt/xlsx, gắn ảnh cho từng dòng của FINAL_VIDEO_PROMPTS.txt theo các thẻ @CHAR-/@LOC-/@PROP- trong khối REFERENCE BINDING của prompt (cột Reference IDs của all-video-prompts.xlsx liệt kê đúng ảnh cần gắn), tạo giọng cho voice-overlay.xlsx.');
    return 0;
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    st.stage = e.stage;
    saveState(slug, st);
    say('', `STAGE: ${e.stage}`, ...e.lines, '', e.code === 10 ? `EXIT 10 — việc của Claude (xem VIỆC CỦA CLAUDE ở trên), xong thì chạy lại.` : `EXIT ${e.code}`);
    return e.code;
  }
}

function listFilms() {
  const films = filmsOnDisk();
  if (!films.length) { say('Chưa có phim nào. Bỏ 2 file (kịch bản + danh sách nhân vật) vào inbox/ rồi chạy: node run-pipeline.mjs'); return; }
  for (const f of films) {
    const st = loadState(f);
    const done = existsSync(join(OUTPUT, f)) && st.stage === 'DONE';
    say(`${f.padEnd(40)} ${done ? 'XONG → output/' + f : `đang ở bước ${st.stage}`}   (${st.title})`);
  }
}

/* ------------------------------ self-test ------------------------------ */

async function selftest() {
  const sample = join(ROOT, 'examples', 'selftest');
  if (!existsSync(sample)) { say('Thiếu examples/selftest/.'); return 1; }
  const tmp = mkdtempSync(join(tmpdir(), 'omni-selftest-'));
  const pk = join(tmp, 'pkg');
  const planDir = 'planning/full-plan';
  const fails = [];
  const ok = (c, m) => { if (!c) fails.push(m); else console.log(`  ok  ${m}`); };
  try {
    for (const p of ['production', 'production-template', 'examples', 'run-pipeline.mjs', 'setup-check.mjs', 'new-story.mjs']) cpSync(join(ROOT, p), join(pk, p), { recursive: true });
    mkdirSync(join(pk, 'inbox'), { recursive: true });
    mkdirSync(join(pk, 'output'), { recursive: true });
    // the two files, with names a user would really use
    cpSync(join(sample, 'input', 'final script.md'), join(pk, 'inbox', 'Kịch bản thử nghiệm (bản cuối).txt'));
    cpSync(join(sample, 'input', 'characters.md'), join(pk, 'inbox', 'Danh sách nhân vật.md'));
    const run = (...a) => { const r = spawnSync(NODE, [join(pk, 'run-pipeline.mjs'), ...a], { cwd: pk, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env } }); return { code: r.status, out: `${r.stdout}${r.stderr}`, stage: (`${r.stdout}`.match(/^STAGE: (\w+)/m) ?? [])[1] }; };
    const copy = (rel, ws) => cpSync(join(sample, rel), join(ws, rel), { recursive: true });
    console.log('selftest: sample story in a temporary copy of this install');
    let r = run();
    ok(r.code === 10 && r.stage === 'SPEAKERS', `files with arbitrary names are recognised; first stop: SPEAKERS (exit ${r.code}, stage ${r.stage})`);
    const slug = (r.out.match(/\[(.+?)\] ===/) ?? [])[1];
    ok(slug === 'the-girl-they-called-ugly' && existsSync(join(pk, `production-${slug}`)) && existsSync(join(pk, `input-${slug}`)), `workspace created: production-${slug}/ and input-${slug}/`);
    ok(readdirSync(join(pk, 'inbox')).filter((x) => !x.startsWith('.')).join() === 'processed', 'the two files moved to inbox/processed/');
    const ws = join(pk, `production-${slug}`);
    // a new film is created with speech fusion pinned ON (the template ships source/speech-fusion.json); the sample's 23 plans were written against the skeleton that existed before
    // the fusion (an action that names the speaker was a cut of its own), and a plan is valid only for the skeleton it was authored on, so the sample is pinned OFF here.
    // The fused skeleton itself (seed, packing, coverage, cut length, the action-with-line gate, compile) is covered by production-template/tools/omni-smoke-test.mjs.
    ok(readJson(join(ws, 'source', 'speech-fusion.json')).speechFusion === 1, 'a new film is created with speech fusion pinned on (source/speech-fusion.json)');
    writeFileSync(join(ws, 'source', 'speech-fusion.json'), JSON.stringify({ speechFusion: 0, reason: 'self-test sample: its plans were written against the skeleton without speech fusion' }));
    // a new film is created with the frame-cast rule pinned ON (source/frame-cast.json): everyone who is in a cut's frame is listed and named in it. The sample's plans were written before the rule
    // (several name a person in the composition without listing them), so it is pinned OFF here; the rule itself is covered by production-template/tools/omni-smoke-test.mjs.
    ok(readJson(join(ws, 'source', 'view-geometry.json')).viewGeometry === 1, 'a new film is created with the view-geometry rule pinned on (source/view-geometry.json)');
    ok(readJson(join(ws, 'source', 'frame-cast.json')).frameCast === 1, 'a new film is created with the frame-cast rule pinned on (source/frame-cast.json)');
    writeFileSync(join(ws, 'source', 'frame-cast.json'), JSON.stringify({ frameCast: 0, reason: 'self-test sample: its plans were written before the frame-cast rule' }));
    // cast continuity is pinned ON in the template and stays on for the sample (its two cuts that dropped someone were rewritten); a film that loses the file is gated as before
    ok(readJson(join(ws, 'source', 'cast-continuity.json')).castContinuity === 1, 'a new film is created with the cast-continuity rule pinned on (source/cast-continuity.json)');
    ok(readJson(join(ws, 'source', 'camera-motion.json')).cameraMotion === 1, 'a new film is created with the camera-motion rule pinned on (source/camera-motion.json: a fixed camera is a written choice)');
    ok(readJson(join(ws, 'source', 'cut-length.json')).maxCutSeconds === 9, 'a new film is created with the cut-length pin (source/cut-length.json: a cut may run to 9s)');
    ok(readJson(join(ws, 'source', 'inner-life.json')).innerLife === 1, 'a new film is created with the inner-life rule pinned on (source/inner-life.json: feeling, want, hides, level; the performance and the next segment follow it)');
    ok(readJson(join(ws, 'source', 'scene-direction.json')).sceneDirection === 1, 'a new film is created with the scene-direction rule pinned on (source/scene-direction.json: turns and set-ups of a scene, the purpose of a cut)');
    // the 15s package ships source/segment-length.json (15s generated, 14s of content, whole seconds), the 10s package does not. The sample's plans were written against the 9s skeleton, so the pin is OFF here;
    // the pinned skeleton, gates and brief are covered by production-template/tools/segment-length-test.mjs.
    if (existsSync(join(ws, 'source', 'segment-length.json'))) {
      const sl = readJson(join(ws, 'source', 'segment-length.json'));
      ok(sl.segmentLength === 1 && sl.maxSegmentSeconds === 15 && sl.maxContentSeconds === 14 && sl.wholeSeconds === true, 'a new film is created with the segment-length pin (source/segment-length.json: 14s of content + 1s hold, whole seconds)');
      writeFileSync(join(ws, 'source', 'segment-length.json'), JSON.stringify({ segmentLength: 0, reason: 'self-test sample: its plans were written against the 9s skeleton' }));
    }
    // owner decision 2026-11-13: the template no longer ships the hold-fill pin, so a clip lasts its content + the 1s end hold (the requested duration and the
    // "Thời lượng (giây)" column follow each segment). The engine still honours a film's own source/hold-fill.json (production-template/tools/hold-fill-test.mjs).
    ok(!existsSync(join(ws, 'source', 'hold-fill.json')), 'a new film is created without the hold-fill pin (each clip lasts its content + the 1s end hold)');
    // the narrative prompt style (source/prompt-style.json) changes the delivered text and the sample's checks read the timed prompt, so it is OFF here;
    // its text is covered by production-template/tools/narrative-test.mjs, and on the film itself by its build.
    for (const [file, key, off] of [['prompt-style', 'promptStyle', 'timeline']]) {
      if (existsSync(join(ws, 'source', `${file}.json`))) {
        ok(readJson(join(ws, 'source', `${file}.json`))[key] === 'narrative', `a new film is created with the ${file} pin (source/${file}.json)`);
        writeFileSync(join(ws, 'source', `${file}.json`), JSON.stringify({ [key]: off, reason: 'self-test sample: its checks were written against the timed shot prompt' }));
      }
    }
    // --selftest --prompt-mode lean runs the same chain with the lean prompt mode pinned instead of the template's (a film's prompt mode is decided before its first export)
    let wantMode = null;
    {
    wantMode = flag('--prompt-mode') ?? readJson(join(ws, 'source', 'prompt-mode.json')).promptMode;
    ok(['compact', 'lean'].includes(readJson(join(ws, 'source', 'prompt-mode.json')).promptMode) && ['compact', 'lean'].includes(wantMode), 'a new film is created with a prompt mode pinned on (source/prompt-mode.json: compact or lean)');
    if (wantMode !== readJson(join(ws, 'source', 'prompt-mode.json')).promptMode) writeFileSync(join(ws, 'source', 'prompt-mode.json'), JSON.stringify({ schema: 'prompt-mode/1', promptMode: wantMode, reason: 'self-test: prompt mode chosen with --prompt-mode' }));
    console.log(`selftest: prompt mode ${wantMode}`);
    }
    copy('source/incidental-speakers.json', ws);
    copy('source/offscreen-audio.json', ws);
    r = run(slug);
    ok(r.code === 10 && r.stage === 'SPECS', `speakers classified → next stop: SPECS (stage ${r.stage})`);
    for (const f of ['tools/spec-characters.mjs', 'tools/spec-locations.mjs', 'tools/spec-props.mjs', 'source/props.curated.json']) copy(f, ws);
    r = run(slug);
    ok(r.code === 10 && r.stage === 'BRIEF', `specs written → next stop: BRIEF (stage ${r.stage})`);
    writeFileSync(join(ws, 'source', 'brief-film.md'), '## The film\n\nSelf-test slice: four scenes of a school drama.\n');
    r = run(slug);
    ok(r.code === 10 && r.stage === 'STAGING' && /chưa có bảng vị trí/.test(r.out), `brief written → next stop: STAGING, the scenes with 2+ characters owe a position sheet (stage ${r.stage})`);
    copy('source/scene-staging.json', ws);
    r = run(slug);
    // stage TIMING (source/beat-timing.json, pinned by the template): the AI's rhythm of every scene comes before the skeleton the plans are written on
    ok(readJson(join(ws, 'source', 'beat-timing.json')).scenes === 'all', 'a new film is created with the beat-timing pin (source/beat-timing.json: scenes "all")');
    ok(r.code === 10 && r.stage === 'TIMING' && existsSync(join(ws, 'planning', 'BEAT-TIMING-WORKLIST.md')), `staging sheets written → next stop: TIMING, the four scenes owe their beat timing (stage ${r.stage})`);
    {
      const bad = readJson(join(sample, 'source', 'beat-timing.json'));
      bad.timing['EP01-S1'] = { ...bad.timing['EP01-S1'], links: [] };
      writeFileSync(join(ws, 'source', 'beat-timing.json'), JSON.stringify(bad));
      r = run(slug);
      ok(r.code === 10 && r.stage === 'TIMING' && /needs a link/.test(r.out), 'a timing that leaves a line next to an action without a link is refused (stage TIMING)');
    }
    copy('source/beat-timing.json', ws);
    r = run(slug);
    ok(r.code === 10 && r.stage === 'PLANS' && /0\/18 segment/.test(r.out), `beat timing written → next stop: PLANS with 18 segments owed, scheduled from the timing (stage ${r.stage})`);
    ok(readFileSync(join(ws, 'planning', 'AUTHOR-BRIEF.md'), 'utf8').includes('Sides, behind and reverse'), 'the generated author brief carries the sides / behind / reverse rule');
    // an author works in a private copy and the lead merges the file back (the way a long film is divided between agents)
    r = run(slug, '--author-copy', 'a1');
    const ac = join(pk, 'work', `${slug}-a1`, `production-${slug}`);
    ok(r.code === 0 && existsSync(join(ac, 'tools', 'plan-status.mjs')) && existsSync(join(pk, 'work', `${slug}-a1`, 'production', 'seedance')) && readdirSync(join(ac, 'planning', 'full-plan')).length === 0, 'a private author copy exists, with the engine linked next to it and an empty full-plan');
    cpSync(join(sample, planDir, 'sc-EP01-S1.mjs'), join(ac, 'planning', 'full-plan', 'sc-EP01-S1.mjs'));
    const chk = spawnSync(NODE, [join(ac, 'tools', 'build-full-video-prompts.mjs'), '--check', 'planning/full-plan/sc-EP01-S1.mjs'], { cwd: ac, encoding: 'utf8', maxBuffer: 1 << 28 });
    ok(chk.status === 0 && /9\/9 segments in the part pass/.test(chk.stdout), `the author checks a plan file in the private copy (9/9 segments pass)${chk.status === 0 ? '' : `\n${chk.stdout.slice(-1500)}`}`);
    r = run(slug, '--merge-author', 'a1');
    ok(r.code === 0 && existsSync(join(ws, 'planning', 'full-plan', 'sc-EP01-S1.mjs')), 'the author file is merged back into the film');
    cpSync(join(sample, planDir), join(ws, 'planning', 'full-plan'), { recursive: true, force: true }); // the other scenes (S1 is identical, so nothing is overwritten wrongly)
    const pf = join(ws, 'planning', 'full-plan', 'sc-EP01-S1.mjs');
    const text = readFileSync(pf, 'utf8');
    // a plan a gate must refuse ("still" is banned): the run must stop at FIX and name the segment and the gate, then pass once the plan is repaired
    writeFileSync(pf, text.replace(/action: (['`])/, (_, q) => `action: ${q}Everything is still. `)); // the sample's plan strings are quoted or backticked
    r = run(slug);
    ok(r.code === 10 && r.stage === 'FIX' && /E01-01/.test(r.out) && /no-static-words/.test(r.out), `a refused plan stops at FIX naming the segment and the gate (exit ${r.code}, stage ${r.stage})`);
    writeFileSync(pf, text);
    r = run(slug);
    ok(r.code === 10 && r.stage === 'VOICETAGS' && existsSync(join(ws, 'planning', 'VOICE-TAGS-WORKLIST.md')), `plans written → next stop: VOICETAGS, every voice-overlay line owes ElevenLabs emotion tags (stage ${r.stage})`);
    {
      const vrows = readJson(join(ws, 'video-full', 'voice-overlay.json')).rows;
      const mkTags = (fn) => { const cnt = new Map(); return { schema: 'voice-tags/1', lines: vrows.map((x) => { const n = (cnt.get(x.segmentId) ?? 0) + 1; cnt.set(x.segmentId, n); return { segment: x.segmentId, n, tagged: fn(x) }; }) }; };
      writeFileSync(join(ws, 'source', 'voice-tags.json'), JSON.stringify(mkTags((x) => `[serious, quietly] ${x.text} extra`)));
      r = run(slug);
      ok(vrows.length > 0 && r.code === 10 && r.stage === 'VOICETAGS' && /words differ/.test(r.out), 'tags that change the words of a line are refused (stage VOICETAGS)');
      writeFileSync(join(ws, 'source', 'voice-tags.json'), JSON.stringify(mkTags((x) => `[sad, whispers] ${x.text}`)));
    }
    r = run(slug);
    ok(r.code === 10 && r.stage === 'SUMMARIES' && existsSync(join(ws, 'planning', 'SEGMENT-SUMMARIES-WORKLIST.md')), `voice tags written → next stop: SUMMARIES, every segment owes a Vietnamese summary (stage ${r.stage})`);
    {
      const S = await import(pathToFileURL(join(ws, 'tools', 'segment-summaries.mjs')).href);
      const norm = readJson(join(ws, 'video-full', 'input.json'));
      const orows = readJson(join(ws, 'video-full', 'voice-overlay.json')).rows;
      const segs = S.listSegments(ws);
      const mk = (withQuotes) => {
        const summaries = {};
        for (const s of segs) summaries[s.segmentId] = `Đoạn thử nghiệm số ${s.position} của cảnh ${s.scene}, các nhân vật hành động theo kịch bản. ${S.speechUnits(s, norm, orows).map((u) => (withQuotes ? `${u.speaker ?? 'Một người'} nói: “${u.text}”${u.label ? ` (${u.label})` : ''}.` : '')).join(' ')}`.trim();
        return { schema: 'segment-summaries-vi/1', summaries };
      };
      ok(segs.length > 0 && segs.some((s) => S.speechUnits(s, norm, orows).length > 0) && orows.length > 0, `the sample has ${segs.length} segments with spoken lines and ${orows.length} external-audio line(s) for the summaries to carry`);
      writeFileSync(join(ws, 'source', 'segment-summaries-vi.json'), JSON.stringify(mk(false)));
      r = run(slug);
      ok(r.code === 10 && r.stage === 'SUMMARIES' && /quoted/.test(r.out), 'summaries that leave out the spoken lines are refused (stage SUMMARIES)');
      writeFileSync(join(ws, 'source', 'segment-summaries-vi.json'), JSON.stringify(mk(true)));
    }
    r = run(slug);
    ok(r.code === 0 && r.stage === 'DONE',`voice tags written → DONE (exit ${r.code}, stage ${r.stage}${r.code === 10 ? `\n${r.out.slice(-1200)}` : ''})`);
    {
      // position lock: the film ran with the pin of the template, the report says what it did, and REPORT.md lists the sheets the AI chose
      const lr = readJson(join(ws, 'planning', 'position-lock-report.json'));
      const rp = readFileSync(join(ws, 'REPORT.md'), 'utf8');
      ok(lr.lock.segments === 18 && lr.lock.carried > 0 && lr.staging.sheets === 4 && lr.staging.ai === 3 && lr.missing.length === 0 && /Khóa vị trí BẬT/.test(rp) && /AI chọn/.test(rp), `the position lock ran: ${lr.lock.carried}/${lr.lock.segments} openings carried, ${lr.staging.sheets} staging sheets (${lr.staging.ai} AI-chosen, listed in REPORT.md)`);
      // frame progression: every scene of the sample says where the camera comes closest; the build reports each cut's size beside its intensity (warnings only)
      if (existsSync(join(ws, 'source', 'frame-progression.json'))) {
        const fp = readJson(join(ws, 'planning', 'frame-progression.json'));
        ok(fp.scenes.length === 4 && fp.scenes.every((s) => s.closest && s.rows.length) && existsSync(join(ws, 'planning', 'FRAME-PROGRESSION-REPORT.md')) && /Cỡ cảnh theo cường độ cảm xúc/.test(rp), `the frame progression ran: ${fp.scenes.length} scenes, each with its closest beat and a table of sizes beside intensity (${fp.scenes.reduce((k, s) => k + s.warnings.length, 0)} warning(s), never a gate), listed in REPORT.md`);
      }
    }
    const out = join(pk, 'output', slug);
    ok(existsSync(out) && JSON.stringify(readdirSync(out).sort()) === JSON.stringify([...SIX].sort()), `output/${slug}/ holds exactly the six files`);
    const m = readJson(join(ws, 'video-full', 'batch-manifest.json'));
    ok(verifyOutput(ws, out, m).length === 0, `the six files agree with each other (${m.canonicalCount} segments)`);
    {
      const vo = JSON.parse(spawnSync(PY, [join(ws, 'tools', 'xlsx_io.py'), 'read', join(out, 'voice-overlay.xlsx')], { encoding: 'utf8', maxBuffer: 1 << 29 }).stdout);
      const vrows = readJson(join(ws, 'video-full', 'voice-overlay.json')).rows;
      ok(vo.rows.length - 1 === vrows.length && vo.rows.slice(1).every((row, k) => row[1].v === `[sad, whispers] ${vrows[k].text}`), `voice-overlay.xlsx: every one of its ${vrows.length} lines carries the emotion tags and the unchanged words`);
    }
    // the delivered files name every character image CHAR-<NAME>-<n>; the checks below read them back with the internal ids (source/reference-id-aliases.json)
    const delivered = readJson(join(ws, 'source', 'reference-id-aliases.json')).aliases;
    const internalOf = Object.fromEntries(Object.entries(delivered).map(([k, v]) => [v, k]));
    const un = (t) => String(t).replace(/(?<![A-Za-z0-9-])(?:CHAR|LOC|PROP)-[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?/g, (x) => internalOf[x] ?? `?${x}`);
    const readBook = (p) => JSON.parse(spawnSync(PY, [join(ws, 'tools', 'xlsx_io.py'), 'read', p], { encoding: 'utf8', maxBuffer: 1 << 29 }).stdout);
    const rawFinal = readFileSync(join(out, 'FINAL_VIDEO_PROMPTS.txt'), 'utf8');
    const lineNumbers = (t) => t.replace(/\n$/, '').split('\n').every((l, k) => l.startsWith(`${k + 1}. `));
    ok(lineNumbers(rawFinal) && lineNumbers(readFileSync(join(out, 'reference-prompts.txt'), 'utf8')), 'every delivered prompt starts with its running number: video prompts (1. …) and reference prompts (1. …, the number of reference-id-list.txt)');
    const finalTxt = un(rawFinal.replace(/^\d+\. /gm, ''));
    ok(delivered['CHAR-CLARA'] === 'CHAR-CLARA-1' && delivered['CHAR-CLARA-CARDIGAN'] === 'CHAR-CLARA-2' && (rawFinal.match(/(?<![A-Za-z0-9-])(?:CHAR|LOC|PROP)-[A-Z0-9-]+/g) ?? []).every((id) => /^(?:CHAR-[A-Z]+-\d+|LOC-\d+|PROP-\d+)$/.test(id)), 'the delivered files name every reference image CHAR-<NAME>-<n>, LOC-<n>, PROP-<n> (CHAR-CLARA-1 base, CHAR-CLARA-2 the cardigan outfit, LOC-1 the first place)');
    ok(finalTxt === readFileSync(join(ws, 'assets', 'all-video-prompts.txt'), 'utf8') && !/@Image\d/.test(finalTxt) && /CHAR-[A-Z]+ = [A-Z]/.test(finalTxt) && /LOC-[A-Z-]+ = /.test(finalTxt) && (finalTxt.match(/@(?:CHAR|LOC|PROP)-[A-Z0-9-]+/g) ?? []).length === (finalTxt.match(/@(?:CHAR|LOC|PROP)-[A-Z0-9-]+ = /g) ?? []).length, 'FINAL_VIDEO_PROMPTS.txt is the Omni build itself (ids read back): every reference declared once (CHAR-X = Name, LOC-X = place), an @ only on a declaration, no @ImageN (that is the Seedance formula)');
    {
      const got = readBook(join(out, 'all-video-prompts.xlsx'));
      const want = readBook(join(ws, 'assets', 'all-video-prompts.xlsx'));
      ok(got.maxCol === want.maxCol + 2 && got.rows[0][want.maxCol].v === 'Tóm tắt segment (tiếng Việt)' && got.rows[0][want.maxCol + 1].v === 'Chú thích ID nhân vật' && got.rows.every((row, k) => want.rows[k].every((c, j) => (typeof row[j].v === 'string' ? un(j === 1 ? row[j].v.replace(/^\d+\. /, '') : row[j].v) : row[j].v) === c.v)) && got.rows.slice(1).some((row) => /CHAR-CLARA-2 = Clara .*mã cũ: CHAR-CLARA-CARDIGAN/.test(row[want.maxCol + 1].v ?? '')), 'all-video-prompts.xlsx is the Omni build\'s own workbook (ids read back) plus the Vietnamese summary column and then the note column that says what each character id is');
      const sum = readJson(join(ws, 'source', 'segment-summaries-vi.json')).summaries;
      const segOf = readJson(join(ws, 'video-full', 'batch-manifest.json')).segments;
      const idOf = new Map((await import(pathToFileURL(join(ws, 'tools', 'segment-summaries.mjs')).href)).listSegments(ws).map((x) => [x.position, x.segmentId]));
      ok(got.rows.slice(1).every((row) => row[want.maxCol].v === sum[idOf.get(row[0].v)]) && segOf.length === got.rows.length - 1, `the summary column sits right after Reference IDs and holds each segment's Vietnamese summary (${got.rows.length - 1} rows)`);
    }
    ok(!/five-panel/.test(readFileSync(join(out, 'reference-prompts.txt'), 'utf8')), 'a v4 film keeps the two-panel reference prompts');
    {
      // reference sheets v2 + spatial model (tools/reference-sheets.mjs, tools/space.mjs): pinned by the template, carried by the sample
      const refTxt = readFileSync(join(out, 'reference-prompts.txt'), 'utf8');
      ok(readJson(join(ws, 'source', 'reference-sheets.json')).referenceSheets === 2 && /landscape 16:9[^]*C\. DETAIL INSETS \(lower right, 3 small panels/.test(refTxt) && /CONDITION OF CLOTHES, SHOES AND ACCESSORIES/.test(refTxt), 'a new film is created with the v2 reference sheets: every character sheet is 16:9 with full body, face close-up and its detail insets, and states the condition of what the person wears');
      ok(readJson(join(ws, 'source', 'spatial-model.json')).spatialModel === 1 && (refTxt.match(/SPACE PLAN \(one single fixed space/g) ?? []).length === 3 && /REVERSE: the camera stands at the north end, at eye level, looking south\. Ahead: the south side/.test(refTxt) && /never a mirrored copy of the establishing panel/.test(refTxt), 'with the spatial model each of the three location sheets is drawn from its space plan: the reverse panel is a camera at the far end looking back, never a mirror');
      ok(/Camera position: raised above the heads, by the double door to the entrance hall, looking toward the far corner turning toward the library;(?: [^;]+;)* tall glass windows over a low run of lockers on the left of the frame and tall navy lockers and wood classroom doors on the right/.test(finalTxt), 'a set-up placed in the space prints its camera position, its background, the doors it sees and both sides of the frame into the video prompt (set-up A of the hallway)');
      const vin = readJson(join(ws, 'video-full', 'input.json'));
      ok(vin.spatialModel === 1 && vin.sceneDirection.scenes['EP01-S1'].setups.every((s) => s.position && s.behind) && /^low, over-the-shoulder shot over @CHAR-CLARA's right shoulder toward @CHAR-LUCAS, looking up; @CHAR-CLARA in the (?:left|right) foreground, [^;]+ in the background(?:; [^;]+)*$/.test(vin.sceneDirection.scenes['EP01-S1'].setups.find((s) => s.id === 'G')?.position ?? '') && !vin.viewGeometry, 'the engine receives every set-up of the hallway scene with its position and background computed from the space (the over-the-shoulder set-up says whose shoulder, toward whom and on which side), and the prose view-geometry reader is off (one geometry)');
      ok(/Camera position: [^.]*over-the-shoulder shot over Liam's right shoulder toward Clara; Liam in the (?:left|right) foreground/.test(finalTxt) && !/looking at (?:Liam|Clara|Lucas), [^.]*over-the-shoulder|over-the-shoulder[^.]*looking at (?:Liam|Clara|Lucas)/.test(finalTxt), 'an over-the-shoulder camera reaches the video prompt as whose shoulder, toward whom and on which side of the frame, never as "looking at" that person');
    }
    if (wantMode === 'lean') ok(readJson(join(ws, 'video-full', 'input.json')).promptMode === 'lean' && /Authoritative identity reference; preserve face, hair, body proportions/.test(finalTxt) && !/Authoritative identity references\.|WARDROBE CONTINUITY LOCK|Stability: Stable|Closing state:|Hard cut from the previous shot\.|Dialogue: none|\bVISUAL\b/.test(finalTxt) && /Held composition: /.test(finalTxt) && /\bACTING\b|PERFORMANCE Play each line as what it is/.test(finalTxt), 'the exported prompts are the lean ones: one short identity / environment line, no long wardrobe lock, no VISUAL section, no constant Stability line, the closing state as the held composition');
    else ok(readJson(join(ws, 'video-full', 'input.json')).promptMode === 'compact' && /Authoritative identity references\./.test(finalTxt) && !/Closing state:|Hard cut from the previous shot\.|Dialogue: none/.test(finalTxt) && /Held composition: /.test(finalTxt), 'the exported prompts are the compact ones: grouped character binding, no Closing state / Hard cut / Dialogue: none, the closing state as the held composition');
    // the Reference IDs column lists the images really attached (an outfit variant is CHAR-X-CODE although the prompt names the tag @CHAR-X), in attachment order
    {
      const book = readBook(join(out, 'all-video-prompts.xlsx'));
      for (const row of book.rows.slice(1)) row[2].v = un(row[2].v);
      let variants = 0;
      let allMatch = true;
      for (let k = 1; k <= m.canonicalCount; k += 1) {
        const att = readJson(join(ws, 'video-full', String(k).padStart(2, '0'), 'source.json')).attachments.sort((a, b) => a.n - b.n);
        if (att.some((a) => a.id === 'CHAR-CLARA-CARDIGAN')) variants += 1;
        if (book.rows[k][2].v !== att.map((a) => a.id).join('; ')) allMatch = false;
      }
      ok(variants > 0 && allMatch, `the Reference IDs column lists the attached images (real ids) in all ${m.canonicalCount} rows, including ${variants} segment(s) that use an outfit image (CHAR-CLARA-CARDIGAN)`);
      ok(/CHAR-CLARA-CARDIGAN/.test(un(readFileSync(join(out, 'reference-id-list.txt'), 'utf8'))) && book.rows.some((row, k) => k > 0 && /CHAR-CLARA-CARDIGAN/.test(row[2].v)), 'the outfit image is in reference-id-list.txt and in the Reference IDs column');
      // an ID that is attached is called by exactly that ID: where CHAR-CLARA-CARDIGAN is attached the prompt says @CHAR-CLARA-CARDIGAN everywhere (binding, body), never @CHAR-CLARA; elsewhere @CHAR-CLARA
      const promptLines = finalTxt.replace(/\n$/, '').split('\n');
      let namedRight = true;
      let variantLines = 0;
      for (let k = 1; k <= m.canonicalCount; k += 1) {
        const att = readJson(join(ws, 'video-full', String(k).padStart(2, '0'), 'source.json')).attachments;
        const line = promptLines[k - 1];
        const hasVariant = att.some((x) => x.id === 'CHAR-CLARA-CARDIGAN');
        const hasBase = att.some((x) => x.id === 'CHAR-CLARA');
        const baseTag = /(?<![A-Za-z0-9-])CHAR-CLARA(?![A-Z0-9-]) = /.test(line);
        const variantTag = /(?<![A-Za-z0-9-])CHAR-CLARA-CARDIGAN = Clara/.test(line);
        if (hasVariant) { variantLines += 1; if (!(variantTag && !baseTag && true)) namedRight = false; }
        if (hasBase && (!baseTag || variantTag)) namedRight = false;
      }
      ok(variantLines > 0 && namedRight, `prompts declare the attached reference by its own id: CHAR-CLARA-CARDIGAN = Clara in the ${variantLines} segments that attach it, CHAR-CLARA = Clara in the others, never both`);
    }
    {
      // R3: the sample runs with the script-presence pin of the template (its plans list every person its action beats make the subject of an action)
      const sp = existsSync(join(ws, 'planning', 'script-presence.json')) ? readJson(join(ws, 'planning', 'script-presence.json')) : null;
      ok(readJson(join(ws, 'source', 'script-presence.json')).scriptPresence === 1 && sp && sp.hits.length > 0 && sp.errors.length === 0 && existsSync(join(ws, 'planning', 'SCRIPT-PRESENCE.md')),
        `a new film is created with the script-presence pin (source/script-presence.json, R3): ${sp?.hits.length ?? 0} subjects of an action read from the script, every one attached with its action (planning/SCRIPT-PRESENCE.md)`);
    }
    r = run(slug);
    ok(r.code === 0, 'running it again on a finished film is safe (exit 0)');
  } catch (e) { fails.push(`the self-test stopped on an unexpected error: ${String(e.message).split('\n')[0]}`); } finally { if (process.env.OMNI_SELFTEST_KEEP) console.log(`selftest: temporary copy kept at ${tmp}`); else rmSync(tmp, { recursive: true, force: true }); }
  if (fails.length) { say('', `SELFTEST FAILED (${fails.length})`, ...fails.map((f) => `  - ${f}`)); return 1; }
  say('', 'SELFTEST PASSED — Node, Python/openpyxl, the engine and every stage of "Chạy pipeline" work on this machine.');
  return 0;
}


/* ------------------------------ main ------------------------------ */

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let code = 0;
  try {
    if (has('--selftest')) code = await selftest();
    else if (flag('--author-copy') || flag('--merge-author')) {
      if (!positional) throw new Stop(2, 'FILES', ['Cần tên phim: node run-pipeline.mjs <phim> --author-copy <tên> | --merge-author <tên> [--overwrite]']);
      if (flag('--author-copy')) authorCopy(positional, flag('--author-copy')); else mergeAuthor(positional, flag('--merge-author'), has('--overwrite'));
    } else if (has('--status') || has('--list')) {
      if (positional && loadState(positional)) say(`${positional}: bước ${loadState(positional).stage}`);
      listFilms();
    } else {
      let slug = positional;
      if (!slug) {
        const taken = await takeFiles();
        if (taken) {
          checkEnvironment();
          const r = await intake(taken.script, taken.characters, taken.fromInbox);
          console.log(r.resumed ? `Hai file này đã có phim "${r.slug}": tiếp tục.` : `Đã nhận 2 file → phim "${r.title}" (${r.slug}).`);
          slug = r.slug;
        } else {
          const open = filmsOnDisk().filter((f) => loadState(f).stage !== 'DONE');
          if (open.length === 1) slug = open[0];
          else if (open.length > 1) throw new Stop(2, 'FILES', [`Có ${open.length} phim đang dở: ${open.join(', ')}. Chạy: node run-pipeline.mjs <tên phim>`]);
          else throw new Stop(2, 'FILES', ['Không có file nào trong inbox/ và không có phim đang dở.', 'Bỏ 2 file (kịch bản + danh sách nhân vật, tên bất kỳ, .txt hoặc .md) vào inbox/ rồi chạy lại: node run-pipeline.mjs']);
        }
      }
      code = await advance(slug);
    }
  } catch (e) {
    if (e instanceof Stop) { say(`STAGE: ${e.stage}`, ...e.lines, '', `EXIT ${e.code}`); code = e.code; } else { console.error(e); code = 1; }
  }
  process.exit(code);
}
