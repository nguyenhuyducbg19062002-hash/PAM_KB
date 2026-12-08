// In các cut của một segment trong plan: cỡ cảnh, người, ai partial, view, composition ngắn.
import { pathToFileURL } from 'node:url';
const [file, id] = process.argv.slice(2);
const m = await import(pathToFileURL(file).href);
const s = m.default.find((x) => x.seedId === id || x.id === id);
s.cuts.forEach((c, i) => console.log(`#${i + 1}`, c.size, '| chars', JSON.stringify(c.characters), '| partial', JSON.stringify((c.performance || []).filter((p) => p.partial).map((p) => p.who)),
  '| view', JSON.stringify(c.view), '| setup', c.setup, '| camPos', String(c.cameraPosition ?? '').slice(0, 80), '| comp', String(c.composition).slice(0, 140)));
