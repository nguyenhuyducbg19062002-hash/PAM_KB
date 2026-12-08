#!/usr/bin/env node
// Builds the two delivery packages from the tracked files of this repository:
//   Omni-Flash-Pipeline-10s-<date>.zip   a new film generates up to 10s per segment (9s of content + the 1s end hold)
//   Omni-Flash-Pipeline-15s-<date>.zip   a new film generates up to 15s per segment (14s of content + the 1s end hold)
// The engine and the tools are the same in both. The only differences: the 10s package has no production-template/source/segment-length.json,
// and the CLAUDE.md of each package opens with one line that says which package it is.
//
//   node make-packages.mjs [--date YYYY-MM-DD] [--out <folder>]
//
// Packs the working tree of the tracked files, so run it after the change is in place. Needs Python (the same one the pipeline uses for xlsx).

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PY = process.env.PYTHON || 'python';
const flag = (name) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : null; };
const date = flag('date') ?? new Date().toISOString().slice(0, 10);
const outDir = resolve(flag('out') ?? ROOT);

export const ROOT_FILES = ['CLAUDE.md', 'GHI-CHU-V7.md', 'HUONG-DAN-CAI-DAT.md', 'HUONG-DAN-SU-DUNG.md', 'README.md', 'check-tools-sync.mjs', 'make-packages.mjs', 'new-story.mjs', 'run-pipeline.mjs', 'setup-check.mjs'];
export const TREES = ['production-template', 'production', 'examples'];
export const DOCS = [
  'docs/audit-2026-11-05/A-audit-omni-flash-v4.md', 'docs/audit-2026-11-05/KE-HOACH-DIEU-CHINH.md', 'docs/audit-2026-11-05/KE-HOACH-HIEU-LUC.md', 'docs/audit-2026-11-05/TONG-HOP-audit-va-ke-hoach.md',
  'docs/dao-dien-hinh-audit-thiet-ke-2026-11-07.md', 'docs/gan-tham-chieu-api-va-tool.md', 'docs/loi-vi-tri-hanh-dong-o-cut-2026-10-22.md', 'docs/nghien-cuu-omni-flash-2026-10-22.md',
  'docs/nguyen-nhan-nham-mat-thu-tu-tai-anh.md', 'docs/nhan-vat-na-na-nhau.md', 'docs/ra-soat-luat-vi-tri-huong-nen-2026-10-31.md', 'docs/yeu-cau-thiet-ke-nhan-vat.md',
];
const PIN = 'production-template/source/segment-length.json';
export const VARIANTS = {
  '10s': { drop: [PIN], line: '> **Gói 10s:** phim mới mỗi segment tối đa 10s (9s nội dung + 1s giữ cuối), dùng cho Omni 1.1 Flash trở lên. Gói này không có `production-template/source/segment-length.json`; mọi chỗ nói về ghim 15s bên dưới không áp dụng cho phim mới.' },
  '15s': { drop: [], line: '> **Gói 15s:** phim mới mỗi segment tối đa 15s (14s nội dung + 1s giữ cuối, số giây nguyên), cần Omni 1.2 Flash. Ghim ở `production-template/source/segment-length.json`.' },
};

function tracked() {
  const r = spawnSync('git', ['ls-files', '-z', '--', ...TREES], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`git ls-files failed: ${r.stderr}`);
  return r.stdout.split('\0').filter(Boolean);
}

function pack(variant) {
  const { drop, line } = VARIANTS[variant];
  const tmp = mkdtempSync(join(tmpdir(), 'omni-package-'));
  try {
    // the pin may be new and not yet tracked: it is added by name for the package that carries it
    const files = [...new Set([...ROOT_FILES, ...tracked(), ...DOCS, PIN])].filter((f) => !drop.includes(f)).sort();
    const claude = join(tmp, 'CLAUDE.md');
    const raw = readFileSync(join(ROOT, 'CLAUDE.md'), 'utf8');
    const nl = raw.indexOf('\n');
    writeFileSync(claude, `${raw.slice(0, nl + 1)}\n${line}\n${raw.slice(nl + 1)}`);
    const zipName = `Omni-Flash-Pipeline-${variant}-${date}.zip`;
    const spec = join(tmp, 'spec.json');
    writeFileSync(spec, JSON.stringify({ root: ROOT, prefix: `Omni-Flash-Pipeline-${variant}`, out: join(outDir, zipName), files, override: { 'CLAUDE.md': claude } }));
    const code = [
      'import json, os, sys, zipfile',
      'spec = json.load(open(sys.argv[1], encoding="utf-8"))',
      'with zipfile.ZipFile(spec["out"], "w", zipfile.ZIP_DEFLATED) as z:',
      '    for f in spec["files"]:',
      '        z.write(spec["override"].get(f, os.path.join(spec["root"], f)), spec["prefix"] + "/" + f)',
      'print(len(spec["files"]))',
    ].join('\n');
    const r = spawnSync(PY, ['-c', code, spec], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`zip failed: ${r.stderr}`);
    console.log(`${zipName}: ${r.stdout.trim()} files`);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  mkdirSync(outDir, { recursive: true });
  for (const v of Object.keys(VARIANTS)) pack(v);
}
