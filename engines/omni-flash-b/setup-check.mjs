#!/usr/bin/env node
// Checks the machine for what the pipeline needs and prints the exact command to fix anything missing. Installs nothing.
//   node setup-check.mjs
// Needs: Node >= 18 (this script itself), Python 3 reachable as `python` (or the command named in env PYTHON) with openpyxl, and the engine files in place.
// Exit code 0 = ready, 1 = something to fix.

import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const win = process.platform === 'win32';
const mac = process.platform === 'darwin';
const problems = [];
const line = (ok, what, detail = '') => console.log(`${ok ? 'OK  ' : 'FAIL'}  ${what}${detail ? `  ${detail}` : ''}`);

const major = Number(process.versions.node.split('.')[0]);
line(major >= 18, `Node.js ${process.versions.node}`, major >= 18 ? '' : '(need >= 18)');
if (major < 18) problems.push(win ? 'winget install OpenJS.NodeJS.LTS   (then open a NEW terminal)' : mac ? 'brew install node' : 'install Node.js >= 18 from https://nodejs.org or your package manager');

const PY = process.env.PYTHON || 'python';
const py = spawnSync(PY, ['--version'], { encoding: 'utf8', shell: false });
const pyOk = !py.error && py.status === 0 && /Python 3/.test(`${py.stdout}${py.stderr}`);
line(pyOk, `Python 3 as "${PY}"`, pyOk ? (py.stdout || py.stderr).trim() : '(not found, or a Windows Store stub, or Python 2)');
if (!pyOk) problems.push(win ? 'winget install Python.Python.3.12   (then open a NEW terminal). If the command is `py` or `python3` instead, set PYTHON to it: PowerShell  $env:PYTHON="py"   bash  export PYTHON=python3' : mac ? 'brew install python   then: export PYTHON=python3' : 'sudo apt install python3 python3-pip   then: export PYTHON=python3');

if (pyOk) {
  const ox = spawnSync(PY, ['-c', 'import openpyxl; print(openpyxl.__version__)'], { encoding: 'utf8' });
  const oxOk = ox.status === 0;
  line(oxOk, 'openpyxl', oxOk ? ox.stdout.trim() : '(not installed)');
  if (!oxOk) problems.push(`${PY} -m pip install openpyxl`);
}

const engine = join(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'scripts', 'protocol.mjs');
const upstream = join(ROOT, 'production', 'seedance', 'shuohao-skills', 'skills', 'novel-storyboard', 'scripts', 'novel-storyboard.mjs');
const template = join(ROOT, 'production-template', 'tools', 'pipeline.mjs');
for (const [name, p] of [['engine (seedance-production)', engine], ['engine upstream (novel-storyboard)', upstream], ['production-template/tools', template]]) {
  line(existsSync(p), name);
  if (!existsSync(p)) problems.push(`missing ${p}: re-extract the zip completely, keeping its folder structure`);
}

if (problems.length) {
  console.log(`\nTO FIX (${problems.length}):\n  - ${problems.join('\n  - ')}\nThen run this check again.`);
  process.exit(1);
}
console.log('\nREADY. Next: node run-pipeline.mjs --selftest   (proves the whole chain works on this machine), then drop the two files in inbox/ and run: node run-pipeline.mjs');
