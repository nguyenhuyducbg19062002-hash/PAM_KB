import { readFileSync } from 'node:fs';
const all = JSON.parse(readFileSync('planning/all-segments.json', 'utf8'));
const input = JSON.parse(readFileSync('planning/omni-input.json', 'utf8'));
const sc = new Map(input.scenes.map((s) => [s.id, s]));
const only = process.argv[2];
for (const s of all.segments) {
  if (only && !s.scene.startsWith(only)) continue;
  const scene = sc.get(s.scene);
  const [a, b] = s.beatRange;
  const bs = scene.beats.slice(a - 1, b);
  const dl = bs.filter((x) => x.kind === 'line').length;
  const chars = [...new Set(s.cuts.flatMap((c) => c.characters))].map((c) => c.replace('CHAR-', '')).join(',');
  const props = [...new Set(s.cuts.flatMap((c) => c.props))].map((c) => c.replace('PROP-', '')).join(',');
  console.log(`${String(s.allIndex).padStart(3)} ${s.scene.padEnd(8)} b${a}-${b}/${scene.beats.length} ${String(s.seconds).padStart(4)}s cuts${s.cuts.length} dl${dl} [${chars}] {${props}} :: ${bs[0].text.slice(0, 60)}`);
}
