// Space first (space3d v1, PAM Studio 2026-12-18): the camera plan ("机位示意", FB reel 1097753559526226).
// A plain top-down drawing of one measured place, drawn by code from references.json (no AI, no cost): north at the
// top with the letters N, S, W, E (the same convention as the 3D cut-away model), the walls, every landmark and fixed
// prop as a grey dot, and one camera as a red dot with a red wedge for what its lens sees. It goes with the camera
// view prompt as one more input, so the image model reads where the camera stands and which way it looks from a
// picture instead of from compass words alone. Same data → same bytes (no timestamps, no fonts).
import { deflateSync } from 'node:zlib';

const W = 1280; const H = 720; const MARGIN = 96;

// ---- a tiny RGB raster -------------------------------------------------------------------------------------------
function canvas() {
  const px = new Uint8Array(W * H * 3).fill(255);
  const blend = (x, y, c, a = 1) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    for (let k = 0; k < 3; k++) px[i + k] = Math.round(px[i + k] * (1 - a) + c[k] * a);
  };
  const disc = (cx, cy, r, c, a = 1) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) blend(x, y, c, a);
  };
  const line = (x0, y0, x1, y1, w, c) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let k = 0; k <= n; k++) disc(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, w / 2, c);
  };
  // Filled polygon (even-odd scanline), limited to a clip box.
  const poly = (pts, c, a, clip = [0, 0, W - 1, H - 1]) => {
    const [cx0, cy0, cx1, cy1] = clip;
    for (let y = Math.max(cy0, Math.floor(Math.min(...pts.map((p) => p[1])))); y <= Math.min(cy1, Math.ceil(Math.max(...pts.map((p) => p[1])))); y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i]; const [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= y + 0.5 && by > y + 0.5) || (by <= y + 0.5 && ay > y + 0.5)) xs.push(ax + ((y + 0.5 - ay) * (bx - ax)) / (by - ay));
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(cx0, Math.ceil(xs[i])); x <= Math.min(cx1, Math.floor(xs[i + 1])); x++) blend(x, y, c, a);
    }
  };
  return { px, disc, line, poly };
}

// Stroke letters on a 4 x 6 grid (no font files: the bytes never depend on the machine).
const GLYPH = {
  N: [[[0, 6], [0, 0], [4, 6], [4, 0]]],
  S: [[[4, 0.6], [3.4, 0], [0.6, 0], [0, 0.6], [0, 2.4], [0.6, 3], [3.4, 3], [4, 3.6], [4, 5.4], [3.4, 6], [0.6, 6], [0, 5.4]]],
  E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]],
  W: [[[0, 0], [1, 6], [2, 2.5], [3, 6], [4, 0]]],
};
function letter(cv, ch, cx, cy, size, c) {
  const s = size / 6; const ox = cx - 2 * s; const oy = cy - 3 * s;
  for (const stroke of GLYPH[ch]) for (let i = 0; i + 1 < stroke.length; i++) cv.line(ox + stroke[i][0] * s, oy + stroke[i][1] * s, ox + stroke[i + 1][0] * s, oy + stroke[i + 1][1] * s, Math.max(3, size / 9), c);
}

// ---- PNG -------------------------------------------------------------------------------------------------------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(px) {
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---- the plan ----------------------------------------------------------------------------------------------------
const INK = [40, 40, 40]; const WALL = [60, 60, 60]; const DOT = [150, 150, 150]; const RED = [215, 30, 30]; const FLOOR = [246, 244, 240];
// size {width, depth} (m); marks [{at: [x, y]}]; cam {at: [x, y], axis (deg, 0 = north, 90 = east), fov (deg)}.
export function cameraPlanPng(size, marks, cam, { outdoor = false } = {}) {
  const cv = canvas();
  const k = Math.min((W - 2 * MARGIN) / size.width, (H - 2 * MARGIN) / size.depth);
  const ox = (W - size.width * k) / 2; const oy = (H - size.depth * k) / 2;
  const P = (p) => [ox + p[0] * k, oy + (size.depth - p[1]) * k]; // north (y = depth) at the top
  const [x0, y0] = P([0, size.depth]); const [x1, y1] = P([size.width, 0]);
  cv.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], FLOOR, 1);
  if (!outdoor) for (const [a, b] of [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]) cv.line(a[0], a[1], b[0], b[1], 8, WALL);
  for (const m of marks) { const [x, y] = P(m.at); cv.disc(x, y, 11, DOT); }
  // What the lens sees: a wedge from the camera to the far side of the place, kept inside the place.
  const [cx, cy] = P(cam.at); const reach = Math.hypot(size.width, size.depth) * k * 1.5; const rad = Math.PI / 180;
  const ray = (deg) => [cx + Math.sin(deg * rad) * reach, cy - Math.cos(deg * rad) * reach];
  const fan = [[cx, cy]]; for (let d = -cam.fov / 2; d <= cam.fov / 2 + 1e-9; d += cam.fov / 24) fan.push(ray(cam.axis + d));
  cv.poly(fan, RED, 0.22, [Math.ceil(x0), Math.ceil(y0), Math.floor(x1), Math.floor(y1)]);
  const edge = (deg) => { const [ex, ey] = ray(deg); const t = Math.min(1, ...[[ex - cx, x0 - cx, x1 - cx], [ey - cy, y0 - cy, y1 - cy]].map(([d, lo, hi]) => (d > 0 ? hi / d : d < 0 ? lo / d : 1))); cv.line(cx, cy, cx + (ex - cx) * t, cy + (ey - cy) * t, 4, RED); };
  edge(cam.axis - cam.fov / 2); edge(cam.axis + cam.fov / 2);
  cv.disc(cx, cy, 16, RED);
  // Compass letters outside the walls, as on the 3D model.
  const L = 44; const gap = 44;
  letter(cv, 'N', (x0 + x1) / 2, y0 - gap, L, INK); letter(cv, 'S', (x0 + x1) / 2, y1 + gap, L, INK);
  letter(cv, 'W', x0 - gap, (y0 + y1) / 2, L, INK); letter(cv, 'E', x1 + gap, (y0 + y1) / 2, L, INK);
  return png(cv.px);
}
