#!/usr/bin/env node
// Blind Ablation Evaluation (bước 4 của quy chuẩn tối ưu ngữ cảnh agent) — so 3 bộ ngữ cảnh trên tác vụ PLANS thật của engine.
//
//   tools\node\node.exe docs\ablation\run-ablation.mjs                      kiểm khô (không tốn token): dựng workspace 3 nhóm, kiểm brief + lint + test
//   tools\node\node.exe docs\ablation\run-ablation.mjs --run [--trials 3]    chạy thật: 3 lần × 3 nhóm, --check, chấm mù, áp ngưỡng +2
//        [--variants A,B,C] [--model opus] [--judge-model sonnet] [--effort high]
//   tools\node\node.exe docs\ablation\run-ablation.mjs --judge-only          chấm lại các plan đã sinh trong .ablation-out/
//
// Mỗi lượt: bản sao riêng của engine (từ --selftest, ngoài repo nên không dính CLAUDE.md nào khác) → thay tài liệu tham chiếu theo nhóm →
// xóa plan cảnh EP01-S1 + AUTHOR-BRIEF.md → engine tự dừng ở PLANS và sinh lại brief TỪ TEMPLATE CỦA NHÓM → Claude viết plan với đúng cờ
// của app (PipelineService.runAgentCli) → --check chấm phần tất định → model khác chấm mù (không biết nhóm) → mở khóa đáp án, tính điểm.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const ENGINE = join(ROOT, 'engines', 'omni-flash-b');
const REL_REFS = 'production/seedance/shuohao-skills/skills/seedance-production/references';
const TOOLS = join(ENGINE, 'production-template', 'tools');
const OUT = join(ROOT, 'docs', 'ablation', '.ablation-out');
const NODE = process.execPath;
const FILM = 'the-girl-they-called-ugly';
const SCENE = 'EP01-S1';
const PLAN = `planning/full-plan/sc-${SCENE}.mjs`;
/** mốc "trước khi cắt chữ" — commit ngay trước 02c2a07 (prune). Ghim cứng, không dùng HEAD~1 (trôi khi có commit mới). */
const BASELINE_REF = '02c2a07~1';
const CRAFT = ['author-brief.template.md', 'performance.md', 'director-craft.md', 'set-dressing.md', 'contract.md'];
const VARIANTS = {
  A: { desc: 'Đủ chữ (bản trước khi cắt, ' + BASELINE_REF + '): 5 tài liệu tham chiếu', from: 'baseline', drop: [] },
  B: { desc: 'Nghiệp vụ gọn (bản hiện hành) + gate space.mjs', from: 'current', drop: [] },
  C: { desc: 'Tối giản: chỉ brief + contract, bỏ performance / director-craft / set-dressing', from: 'current', drop: ['performance.md', 'director-craft.md', 'set-dressing.md'] },
};
// 100 điểm: 20 tất định từ --check, 80 do giám khảo mù chấm (README.md)
const RUBRIC = { spatial: 35, props: 25, directing: 20 };

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const opt = (f, d) => { const i = argv.indexOf(f); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const mode = has('--judge-only') ? 'judge' : has('--run') ? 'run' : 'dry';
const trials = Math.max(1, Number(opt('--trials', 3)) || 3);
const variants = opt('--variants', 'A,B,C').split(',').map((s) => s.trim().toUpperCase()).filter((v) => VARIANTS[v]);
const model = opt('--model', 'opus');
const judgeModel = opt('--judge-model', 'sonnet');
const effort = opt('--effort', null);
const die = (m) => { console.error(`LỖI: ${m}`); process.exit(1); };

// ------------------------------------------------------------------ tiện ích

function git(args) { return execFileSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }); }

function variantRefs(v) {
  const m = new Map();
  for (const f of CRAFT) {
    if (VARIANTS[v].drop.includes(f)) continue;
    let txt = null;
    if (VARIANTS[v].from === 'baseline') {
      try { txt = git(['show', `${BASELINE_REF}:engines/omni-flash-b/${REL_REFS}/${f}`]); } catch { die(`không đọc được ${f} ở ${BASELINE_REF} (repo thiếu lịch sử?)`); }
    } else txt = readFileSync(join(ENGINE, REL_REFS, f), 'utf8');
    m.set(f, txt);
  }
  return m;
}

/** claude.exe như ClaudeCli.exe(): biến CLAUDE_CLI → npm → ~/.local/bin → PATH. Không dùng claude.cmd (spawn không có shell sẽ ENOENT). */
function claudeExe() {
  const c = [process.env.CLAUDE_CLI,
    process.env.APPDATA && join(process.env.APPDATA, 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe'),
    join(homedir(), '.local', 'bin', 'claude.exe')].filter(Boolean);
  for (const p of c) if (existsSync(p)) return p;
  const w = spawnSync('where', ['claude.exe'], { encoding: 'utf8' });
  const hit = (w.stdout || '').split(/\r?\n/).find(Boolean);
  return hit && existsSync(hit) ? hit : null;
}

const posix = (p) => { let s = resolve(p).replace(/\\/g, '/'); if (/^[A-Za-z]:/.test(s)) s = `/${s[0].toLowerCase()}${s.slice(2)}`; return s; };
const editRule = (p) => `Edit(/${posix(p)}/**)`; // như PipelineService.editRule: đường dẫn tuyệt đối

function runClaude({ cwd, system, prompt, tools, allowed = [], disallowed = [], useModel, timeoutMs }) {
  const exe = claudeExe();
  if (!exe) die('không tìm thấy claude.exe (đặt CLAUDE_CLI=<đường dẫn claude.exe> hoặc cài Claude Code)');
  const sys = join(mkdtempSync(join(tmpdir(), 'abl-sys-')), 'system.md');
  writeFileSync(sys, system, 'utf8');
  const args = ['-p', '--output-format', 'json', '--append-system-prompt-file', sys, '--tools', tools,
    '--setting-sources', '', '--strict-mcp-config', '--disable-slash-commands', '--permission-mode', 'dontAsk',
    '--no-session-persistence', '--model', useModel];
  if (effort) args.push('--effort', effort);
  if (allowed.length) args.push('--allowedTools', ...allowed);
  if (disallowed.length) args.push('--disallowedTools', ...disallowed);
  // prompt qua stdin: dòng lệnh Windows giới hạn 32 767 ký tự (bản cũ đưa ~37–42 KB vào argv → ENAMETOOLONG)
  const r = spawnSync(exe, args, { cwd, input: prompt, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 1 << 28,
    env: { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' } });
  rmSync(dirname(sys), { recursive: true, force: true });
  let json = null;
  try { json = JSON.parse(r.stdout); } catch { /* lỗi in ra ở dưới */ }
  return { code: r.status, error: r.error?.code ?? null, text: json?.result ?? '', cost: Number(json?.total_cost_usd ?? 0), raw: r.stdout || r.stderr || '' };
}

// ------------------------------------------------------------------ workspace

/** bản sao engine đã chạy trọn mẫu selftest (một lần), dùng làm gốc cho mọi lượt */
function baseWorkspace() {
  const r = spawnSync(NODE, ['run-pipeline.mjs', '--selftest'], { cwd: ENGINE, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, OMNI_SELFTEST_KEEP: '1' } });
  const out = `${r.stdout}${r.stderr}`;
  const kept = out.match(/temporary copy kept at (.+)/)?.[1]?.trim();
  if (!/SELFTEST PASSED/.test(out)) { if (kept) rmSync(kept, { recursive: true, force: true }); die(`engine --selftest không qua — sửa engine trước:\n${out.split('\n').filter((l) => /SELFTEST|^ {2}- /.test(l)).join('\n')}`); }
  return { pkg: join(kept, 'pkg'), cleanup: () => rmSync(kept, { recursive: true, force: true }) };
}

/** dựng workspace một lượt: thay tài liệu theo nhóm, xóa plan cảnh đích + brief, để engine dừng ở PLANS và sinh brief từ template nhóm */
function prepareTrial(basePkg, dir, v) {
  rmSync(dir, { recursive: true, force: true });
  cpSync(basePkg, join(dir, 'pkg'), { recursive: true });
  const pkg = join(dir, 'pkg');
  const refs = join(pkg, REL_REFS);
  for (const f of CRAFT) rmSync(join(refs, f), { force: true });
  for (const [f, txt] of variantRefs(v)) writeFileSync(join(refs, f), txt, 'utf8');
  const ws = join(pkg, `production-${FILM}`);
  rmSync(join(ws, PLAN), { force: true });
  rmSync(join(ws, 'planning', 'AUTHOR-BRIEF.md'), { force: true });
  const r = spawnSync(NODE, ['run-pipeline.mjs', FILM], { cwd: pkg, encoding: 'utf8', maxBuffer: 1 << 28 });
  const out = `${r.stdout}${r.stderr}`;
  const stage = out.match(/^STAGE: (\w+)/m)?.[1];
  if (r.status !== 10 || stage !== 'PLANS') die(`nhóm ${v}: engine không dừng ở PLANS (exit ${r.status}, stage ${stage})\n${out.slice(-1500)}`);
  const brief = join(ws, 'planning', 'AUTHOR-BRIEF.md');
  if (!existsSync(brief)) die(`nhóm ${v}: engine không sinh lại planning/AUTHOR-BRIEF.md`);
  const task = out.slice(out.indexOf('STAGE: PLANS')).trim();
  return { pkg, ws, brief: readFileSync(brief, 'utf8'), task };
}

/** --check plan cảnh đích: { passed, total, fails[] } (20 điểm tất định = 20 × passed/total) */
function checkPlan(ws) {
  if (!existsSync(join(ws, PLAN))) return { passed: 0, total: 0, missing: true, fails: ['không có file plan'], report: '' };
  const r = spawnSync(NODE, ['tools/build-full-video-prompts.mjs', '--check', PLAN], { cwd: ws, encoding: 'utf8', maxBuffer: 1 << 28 });
  const out = `${r.stdout}${r.stderr}`;
  const segs = [...out.matchAll(/^(E\d+-\d+) \(.*?\) — (PASS|FAIL)/gm)];
  const fails = [...out.matchAll(/^\s+✗ (.+)$/gm)].map((m) => m[1]);
  if (!segs.length) fails.unshift(`--check không chạy được: ${out.split('\n').filter(Boolean).slice(-3).join(' | ')}`);
  return { passed: segs.filter((m) => m[2] === 'PASS').length, total: segs.length, fails, report: out };
}

const engineClaudeMd = () => readFileSync(join(ENGINE, 'CLAUDE.md'), 'utf8');
const SYSTEM_RULES = `You are operating the Omni Flash Pipeline through Claude Code (print mode, no human at the keyboard).
Ground rules:
- Working dir is the pipeline root; use relative paths. Write ONLY ${`production-${FILM}/${PLAN}`}.
- Bash is only for \`node <script>\` and read-only commands. Never run \`run-pipeline.mjs\`, \`node -e\`/\`--eval\`, loosen gates, or edit \`tools/\`. Write \`.mjs\` with Write/Edit, never shell heredocs.
`;

// ------------------------------------------------------------------ chấm mù

function judgePrompt(script, staging, planText, check) {
  return `You are a film director grading ONE shot plan for a short drama scene. You do not know who wrote it or how; grade only what is on the page.
Scene: ${SCENE}. Below: the script, the staging (where people and objects stand), the plan, and the deterministic checker's findings.

Score three criteria (integers):
- spatial (0-${RUBRIC.spatial}): character placement and the 180-degree axis — left/right of frame, facing, foreground/background consistent with STAGING; no axis jumps.
- props (0-${RUBRIC.props}): @PROP-* / items on the right side of frame, never listed when out of frame, no vanishing or jumping between cuts.
- directing (0-${RUBRIC.directing}): purpose of each cut, choice of closest, cut rhythm, not mechanically following whoever speaks; performance readable.
A checker failure about space or props must cost points in that criterion. Do not use tools.
Answer with ONLY one JSON object: {"spatial": n, "props": n, "directing": n, "why": "<two short sentences>"}

===== SCRIPT =====
${script}

===== STAGING =====
${staging}

===== PLAN (${PLAN}) =====
${planText}

===== CHECKER (--check) =====
${check.total ? `${check.passed}/${check.total} segments pass` : 'the plan could not be checked'}${check.fails.length ? `\n${check.fails.join('\n')}` : ''}
`;
}

function parseScore(text) {
  const m = String(text).match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    const c = (k) => Math.max(0, Math.min(RUBRIC[k], Math.round(Number(j[k]) || 0)));
    return { spatial: c('spatial'), props: c('props'), directing: c('directing'), why: String(j.why ?? '') };
  } catch { return null; }
}

function stagingText(ws) {
  const src = join(ws, 'source', 'scene-staging.json');
  if (!existsSync(src)) return '(no staging file)';
  const all = JSON.parse(readFileSync(src, 'utf8'));
  const list = Array.isArray(all) ? all : all.entries ?? all.sheets ?? Object.values(all);
  return JSON.stringify(list.filter((e) => JSON.stringify(e).includes(SCENE.split('-')[1]) || e?.scene === SCENE), null, 1).slice(0, 12000);
}

function judgeAll() {
  const keyFile = join(OUT, 'answer-key.PRIVATE.json');
  if (!existsSync(keyFile)) die('chưa có kết quả chạy (.ablation-out/answer-key.PRIVATE.json) — chạy --run trước');
  const key = JSON.parse(readFileSync(keyFile, 'utf8'));
  const judgeDir = mkdtempSync(join(tmpdir(), 'abl-judge-')); // thư mục trống: giám khảo không có gì để đọc
  const results = [];
  for (const k of key) {
    const dir = join(OUT, k.blindId);
    const check = JSON.parse(readFileSync(join(dir, 'check.json'), 'utf8'));
    const planText = existsSync(join(dir, 'plan.mjs')) ? readFileSync(join(dir, 'plan.mjs'), 'utf8') : '(no plan was written)';
    const p = judgePrompt(readFileSync(join(dir, 'script.md'), 'utf8'), readFileSync(join(dir, 'staging.json'), 'utf8'), planText, check);
    let score = null;
    let cost = 0;
    for (let i = 0; i < 2 && !score; i++) {
      const r = runClaude({ cwd: judgeDir, system: 'You grade film shot plans. Output only the JSON object asked for.', prompt: p, tools: '', useModel: judgeModel, timeoutMs: 10 * 60_000 });
      cost += r.cost;
      score = parseScore(r.text);
    }
    if (!score) die(`giám khảo không trả JSON hợp lệ cho ${k.blindId}`);
    const det = check.total ? Math.round((20 * check.passed) / check.total * 10) / 10 : 0;
    const total = score.spatial + score.props + score.directing + det;
    writeFileSync(join(dir, 'judge.json'), `${JSON.stringify({ ...score, deterministic: det, total, judgeCost: cost }, null, 2)}\n`);
    results.push({ ...k, ...score, deterministic: det, total, judgeCost: cost });
    console.log(`  ${k.blindId}: ${total.toFixed(1)}/100`);
  }
  rmSync(judgeDir, { recursive: true, force: true });
  report(results);
}

// ------------------------------------------------------------------ báo cáo + ngưỡng +2

function report(results) {
  const by = {};
  for (const r of results) (by[r.variant] ??= []).push(r);
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };
  const stat = Object.fromEntries(Object.entries(by).map(([v, rs]) => [v, { n: rs.length, mean: mean(rs.map((r) => r.total)), sd: sd(rs.map((r) => r.total)),
    check: mean(rs.map((r) => r.deterministic)), gen$: rs.reduce((s, r) => s + (r.genCost || 0), 0) }]));
  const lines = ['# Kết quả chấm mù', '', `Mô hình viết: \`${model}\` · giám khảo: \`${judgeModel}\` · mốc nhóm A: \`${BASELINE_REF}\``, '',
    '| Nhóm | Lượt | Điểm TB /100 | Lệch chuẩn | --check TB /20 | Chi phí viết $ |', '|---|---|---|---|---|---|'];
  for (const v of Object.keys(VARIANTS)) if (stat[v]) lines.push(`| ${v} — ${VARIANTS[v].desc} | ${stat[v].n} | ${stat[v].mean.toFixed(1)} | ${stat[v].sd.toFixed(1)} | ${stat[v].check.toFixed(1)} | ${stat[v].gen$.toFixed(2)} |`);
  lines.push('', '## Quyết định (ngưỡng +2 điểm trung bình)', '');
  const decide = (more, less, what) => {
    if (!stat[more] || !stat[less]) return;
    const d = stat[more].mean - stat[less].mean;
    const few = Math.min(stat[more].n, stat[less].n) < 3 ? ' (dưới 3 lượt mỗi nhóm — chưa đủ để quyết)' : '';
    lines.push(`- ${more} so với ${less}: ${d >= 0 ? '+' : ''}${d.toFixed(1)} điểm → ${d >= 2 ? `GIỮ phần chữ thêm của ${more}` : `BỎ phần chữ thêm của ${more} (${what})`}${few}`);
  };
  decide('A', 'B', 'chữ đã cắt ở commit 02c2a07 không cần khôi phục');
  decide('B', 'C', 'performance / director-craft / set-dressing không đáng tiền ngữ cảnh');
  writeFileSync(join(OUT, 'report.md'), `${lines.join('\n')}\n`, 'utf8');
  writeFileSync(join(OUT, 'results.json'), `${JSON.stringify({ model, judgeModel, baseline: BASELINE_REF, stat, results }, null, 2)}\n`, 'utf8');
  console.log(`\n${lines.join('\n')}\n\nĐã ghi ${join(OUT, 'report.md')}`);
}

// ------------------------------------------------------------------ chạy

console.log('=== BỘ NGỮ CẢNH 3 NHÓM ===');
for (const v of Object.keys(VARIANTS)) {
  const m = variantRefs(v);
  const bytes = Buffer.byteLength(engineClaudeMd()) + [...m.values()].reduce((s, t) => s + Buffer.byteLength(t), 0);
  console.log(`Nhóm ${v}: ${bytes} bytes (CLAUDE.md + ${[...m.keys()].join(', ')}) — ${VARIANTS[v].desc}`);
}

if (mode === 'judge') { judgeAll(); process.exit(0); }

console.log('\n=== KIỂM TẤT ĐỊNH ===');
for (const t of ['agent-context-lint.mjs', 'space-test.mjs', 'author-brief-test.mjs']) {
  const r = spawnSync(NODE, [join(TOOLS, t)], { encoding: 'utf8', maxBuffer: 1 << 28 });
  console.log(`${t}: ${(r.stdout || r.stderr).trim().split('\n').pop()}`);
  if (r.status !== 0) die(`${t} không qua`);
}
const base = baseWorkspace();
console.log('engine --selftest: PASSED');
try {
  if (mode === 'dry') {
    // dựng thử workspace từng nhóm: chứng minh brief sinh từ đúng template của nhóm và engine dừng ở PLANS
    const tmp = mkdtempSync(join(tmpdir(), 'abl-dry-'));
    const marker = { A: 'Who is in the picture', B: 'Single source of truth', C: 'Single source of truth' };
    for (const v of variants) {
      const t = prepareTrial(base.pkg, join(tmp, v), v);
      if (!t.brief.includes(marker[v])) die(`nhóm ${v}: AUTHOR-BRIEF.md không sinh từ template của nhóm (thiếu "${marker[v]}")`);
      const dropped = VARIANTS[v].drop.filter((f) => existsSync(join(t.pkg, REL_REFS, f)));
      if (dropped.length) die(`nhóm ${v}: còn tài liệu đáng lẽ đã bỏ: ${dropped.join(', ')}`);
      console.log(`Nhóm ${v}: workspace dừng ở PLANS, brief ${Buffer.byteLength(t.brief)} bytes từ template nhóm ✓`);
    }
    rmSync(tmp, { recursive: true, force: true });
    const exe = claudeExe();
    console.log(`claude.exe: ${exe ?? 'KHÔNG THẤY — --run sẽ không chạy được (đặt CLAUDE_CLI)'}`);
    console.log('\nKiểm khô xong. Chạy thật: tools\\node\\node.exe docs\\ablation\\run-ablation.mjs --run --trials 3');
    process.exit(exe ? 0 : 1);
  }

  // --run: sinh plan (thứ tự lượt xáo trộn để không nhóm nào luôn chạy trước)
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const jobs = [];
  for (const v of variants) for (let t = 1; t <= trials; t++) jobs.push({ variant: v, trial: t });
  for (let i = jobs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [jobs[i], jobs[j]] = [jobs[j], jobs[i]]; }
  const work = mkdtempSync(join(tmpdir(), 'abl-run-'));
  const key = [];
  jobs.forEach((job, i) => {
    const blindId = `blind-${String(i + 1).padStart(2, '0')}`;
    const t = prepareTrial(base.pkg, join(work, blindId), job.variant);
    const task = `${t.task}\n\nIn this run write ONLY production-${FILM}/${PLAN} (scene ${SCENE}); the other scenes' plans are done. Verify it with: cd production-${FILM} && node tools/build-full-video-prompts.mjs --check ${PLAN}`;
    console.log(`${blindId}: đang viết plan…`);
    const r = runClaude({
      cwd: t.pkg, system: `${SYSTEM_RULES}\n${engineClaudeMd()}`, prompt: task, tools: 'Read,Write,Edit,Glob,Grep,Bash', useModel: model, timeoutMs: 40 * 60_000,
      allowed: ['Read', 'Glob', 'Grep', 'Bash(node:*)', 'Bash(cd:*)', 'Bash(pwd)', 'Bash(ls:*)', 'Bash(head:*)', 'Bash(tail:*)', 'Bash(wc:*)', 'Bash(grep:*)', editRule(join(t.ws, 'planning', 'full-plan'))],
      disallowed: ['Bash(*run-pipeline*)', 'Bash(node -e:*)', 'Bash(node --eval:*)', 'Bash(node -p:*)', 'Bash(node --print:*)'],
    });
    const check = checkPlan(t.ws);
    const dir = join(OUT, blindId);
    mkdirSync(dir, { recursive: true });
    if (existsSync(join(t.ws, PLAN))) cpSync(join(t.ws, PLAN), join(dir, 'plan.mjs'));
    writeFileSync(join(dir, 'check.json'), `${JSON.stringify({ passed: check.passed, total: check.total, fails: check.fails }, null, 2)}\n`);
    writeFileSync(join(dir, 'script.md'), readFileSync(join(t.pkg, `input-${FILM}`, readdirSync(join(t.pkg, `input-${FILM}`)).find((f) => /script/i.test(f)) ?? 'final script.md'), 'utf8'));
    writeFileSync(join(dir, 'staging.json'), stagingText(t.ws));
    writeFileSync(join(dir, 'agent-log.txt'), r.raw); // không gửi cho giám khảo
    key.push({ blindId, variant: job.variant, trial: job.trial, exitCode: r.code, spawnError: r.error, genCost: r.cost });
    console.log(`${blindId}: ${r.error ? `LỖI gọi claude (${r.error})` : `xong ($${r.cost.toFixed(2)})`}, --check ${check.passed}/${check.total}`);
    rmSync(join(work, blindId), { recursive: true, force: true });
  });
  rmSync(work, { recursive: true, force: true });
  writeFileSync(join(OUT, 'answer-key.PRIVATE.json'), `${JSON.stringify(key, null, 2)}\n`, 'utf8');
  if (key.every((k) => k.spawnError || !existsSync(join(OUT, k.blindId, 'plan.mjs')))) die('không lượt nào sinh được plan — xem agent-log.txt trong .ablation-out/');
  console.log('\n=== CHẤM MÙ ===');
  judgeAll();
} finally {
  base.cleanup();
}
