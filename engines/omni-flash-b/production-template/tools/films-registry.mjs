// The finished films the engine is measured against (hash-baselines.mjs: v1-v4 byte for byte; inventory-v4-v5.mjs: v5 against v4).
// Each entry is a workspace whose video-full/input.json + plan.json are the pair its delivered prompts were built from. A folder that is missing is reported, never silently dropped.
// delivered films live in the read-only archive (old tree); OMNI_ARCHIVE_ROOT moves it
const ROOT = process.env.OMNI_ARCHIVE_ROOT ?? 'D:/Production Omni flash';
export const FILMS = [
  { name: 'face-he-destroyed', dir: `${ROOT}/run-face-destroyed/Omni-Flash-Pipeline/production-the-face-he-destroyed` },
  { name: 'duong-chi-do-lean', dir: `${ROOT}/run-duong-chi-do-framecast/Omni-Flash-Pipeline/production-the-red-thread` },
  { name: 'duong-chi-do-compact', dir: `${ROOT}/run-duong-chi-do-framecast/Omni-Flash-Pipeline/production-cmp-compact` },
  { name: 'duong-chi-do-full', dir: `${ROOT}/run-duong-chi-do-framecast/Omni-Flash-Pipeline/production-cmp-full` },
  { name: 'kbha-tap3', dir: `${ROOT}/run-kbha-tap3-framecast/Omni-Flash-Pipeline/production-the-dons-forgotten-queen` },
  { name: 'hired-daughter', dir: `${ROOT}/run-hired-daughter/Omni-Flash-Pipeline/production-dua-con-gai-duoc-thue` },
  { name: 'nguoi-me', dir: `${ROOT}/run-nguoi-me/Omni-Flash-Pipeline/production-nguoi-me-bi-xoa-ten` },
];
