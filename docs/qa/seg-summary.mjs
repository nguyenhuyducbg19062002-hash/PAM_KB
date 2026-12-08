// Tóm tắt từng prompt giao: thời lượng, các shot (cỡ cảnh, ai, hành động ngắn) và câu thoại.
import { readFileSync } from 'node:fs';
const rows = readFileSync(process.argv[2], 'utf8').split(/\r?\n/).filter(Boolean);
for (const row of rows) {
  const n = row.match(/^(\d+)\./)?.[1];
  const dur = row.match(/Requested duration: ([\d.]+)/)?.[1];
  const refs = [...row.matchAll(/@(CHAR|LOC|PROP)-[A-Z0-9-]+/g)].map((m) => m[0]);
  console.log(`\n=== ${n} (${dur}s) refs: ${[...new Set(refs)].join(' ')}`);
  const state = row.match(/SCENE STATE (.{0,260})/)?.[1];
  if (state) console.log(`  state: ${state.split(' TIMELINE')[0]}`);
  for (const shot of row.split(/(?=\[\d+(?:\.\d+)?-\d+(?:\.\d+)?s\]|\[final hold\])/).slice(1)) {
    const t = shot.match(/^\[([^\]]+)\]/)[1];
    const size = shot.match(/Shot size: ([^]+?) Camera/)?.[1] ?? '';
    const cam = shot.match(/Camera position: (.+?) (?:Composition|Framing|Subject)/)?.[1] ?? '';
    const act = shot.match(/Action: (.+?)(?: Performance:| Dialogue:| Sound| Eyeline| \[|$)/)?.[1] ?? '';
    const dia = [...shot.matchAll(/- ([A-Z][^,:"]{0,30})[^"]*?: "([^"]+)"/g)].map((m) => `${m[1]}: "${m[2]}"`);
    console.log(`  [${t}] ${size} | ${cam.slice(0, 90)} | ${act.slice(0, 160)}`);
    for (const d of dia) console.log(`      🗣 ${d}`);
  }
}
