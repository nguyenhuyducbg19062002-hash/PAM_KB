// The only coupling point between seedance-production and the upstream novel-storyboard skill.
//
// Everything re-exported here is protocol-neutral (no H3 syntax, no Chinese prompt text):
//   DEFAULT_PARAMS  segment/cut length limits (upstream default 15s segment — Omni overrides it with 10s total / 9s content in protocol.mjs; 2–5s cut, on-screen cap)
//   SHOT_SIZES      shot-size enum; we use its English `phrase`
//   segSeconds      segment duration = sum of cut seconds (never stored separately)
//   slug            filesystem-safe name
//
// If this skill is ever copied out on its own, replace this file with local copies of the four
// definitions above. Nothing else in seedance-production imports from upstream.

export { DEFAULT_PARAMS, SHOT_SIZES, segSeconds, slug } from '../../novel-storyboard/scripts/novel-storyboard.mjs';
