// Offline guard for golden runs (Continuity V1.1, P0). Loaded with `node --import` before the pipeline.
// Every network, DNS, child-process and worker entry point throws and is logged to SD25_GUARD_LOG.
// A golden run is valid only if its log has one ACTIVE line and no BLOCKED line.
import { createRequire, syncBuiltinESMExports } from 'node:module';
import { appendFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const LOG = process.env.SD25_GUARD_LOG;
const note = (s) => { if (LOG) { try { appendFileSync(LOG, s + '\n'); } catch { /* log dir not writable: the run still fails on use */ } } };
const block = (name) => function blocked() { note(`BLOCKED ${name}`); throw new Error(`offline-guard: ${name} is blocked in golden runs`); };

const targets = {
  http: ['request', 'get', 'createServer'],
  https: ['request', 'get', 'createServer'],
  http2: ['connect', 'createServer', 'createSecureServer'],
  net: ['connect', 'createConnection', 'createServer'],
  tls: ['connect', 'createServer', 'createSecureContext'],
  dgram: ['createSocket'],
  dns: ['lookup', 'lookupService', 'resolve', 'resolve4', 'resolve6', 'resolveAny', 'resolveCname', 'resolveMx', 'resolveNs', 'resolveSrv', 'resolveTxt', 'reverse'],
  'dns/promises': ['lookup', 'lookupService', 'resolve', 'resolve4', 'resolve6', 'resolveAny', 'reverse'],
  child_process: ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork'],
};
for (const [m, fns] of Object.entries(targets)) {
  const mod = require(m);
  for (const f of fns) if (typeof mod[f] === 'function') mod[f] = block(`${m}.${f}`);
}
require('net').Socket.prototype.connect = block('net.Socket.prototype.connect');
const wt = require('worker_threads');
wt.Worker = function Worker() { return block('worker_threads.Worker')(); };
for (const g of ['fetch', 'WebSocket', 'EventSource']) if (g in globalThis) globalThis[g] = block(g);
process.dlopen = block('process.dlopen');
syncBuiltinESMExports();
note(`ACTIVE pid=${process.pid} argv=${JSON.stringify(process.argv.slice(1))}`);
