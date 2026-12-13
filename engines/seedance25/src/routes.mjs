// Render route profiles (Continuity V1.1, config/routes.json). Each route carries its own image limit;
// the core has no image-limit constant. Read only for films with "continuity": "v1.1".
import { join, readJSON } from './util.mjs';

export const PROMPT_PREFIXES = ['numbered'];

export function validateRoutes(cfg) {
  const E = [];
  const err = (where, msg) => E.push({ rule: 'RT0', where: `config/routes.json ${where}`, msg });
  if (cfg?.schema !== 'routes/1') err('schema', 'schema must be "routes/1"');
  const routes = cfg?.routes;
  if (!routes || typeof routes !== 'object' || !Object.keys(routes).length) { err('routes', 'at least one route'); return E; }
  for (const [id, r] of Object.entries(routes)) {
    if (!Number.isInteger(r?.max_images) || r.max_images < 1) err(id, 'max_images: a whole number of reference images the route accepts');
    if (typeof r?.duration_pad_s !== 'number' || r.duration_pad_s < 0) err(id, 'duration_pad_s: seconds rendered after duration_s (0 or more)');
    if (r?.max_render_s !== undefined && (!Number.isInteger(r.max_render_s) || r.max_render_s < 1)) err(id, 'max_render_s: longest render the route accepts, whole seconds');
    if (!PROMPT_PREFIXES.includes(r?.prompt_prefix)) err(id, `prompt_prefix must be ${PROMPT_PREFIXES.join(' | ')}`);
    if (typeof r?.verified !== 'string' || !r.verified) err(id, 'verified: how the values were confirmed');
    // Optional packing a film takes from its route through tools/production_preset.mjs --route (Owner 2026-12-11).
    const pk = r?.packing;
    if (pk !== undefined && (typeof pk !== 'object' || (pk.max_segments !== undefined && !(Number.isInteger(pk.max_segments) && pk.max_segments >= 1)) || (pk.cross_episode !== undefined && typeof pk.cross_episode !== 'boolean') || (pk.prompt_chars !== undefined && pk.prompt_chars !== null && !(Number.isInteger(pk.prompt_chars) && pk.prompt_chars > 0)))) err(id, 'packing: {max_segments (whole number), cross_episode (true|false), prompt_chars (whole number, or null for no cap)}');
  }
  return E;
}

// Seconds to render: duration_s plus the route's tail pad, never past the route's longest render
// (a 30 s segment on a 30 s route gets no tail). Never shorter than duration_s.
export function renderDuration(route, duration_s) {
  const padded = duration_s + (route.duration_pad_s || 0);
  return route.max_render_s ? Math.max(duration_s, Math.min(padded, route.max_render_s)) : padded;
}

export function loadRoutes(root) {
  const cfg = readJSON(join(root, 'config', 'routes.json'));
  const errors = validateRoutes(cfg);
  if (errors.length) throw new Error(errors.map((e) => `${e.where}: ${e.msg}`).join('; '));
  return cfg.routes;
}
