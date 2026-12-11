// Prompt in the owner's layout (pin source/prompt-style.json { "promptStyle": "sep" }; PAM 2026-12-11, after the owner's film THE LAST KEY:
// 18 clips, 0 mixed faces with 4-7 people per clip, 61/61 lines spoken).
//
// The PAM prompt (GENERATION GOAL / REFERENCE BINDING / SCENE STATE / TIMELINE / PERFORMANCE / CAMERA / AUDIO / CONSTRAINTS) is re-laid as the owner
// writes it: the references with what each image is for ("show each person once; ignore the backgrounds", "location only; take no people from it"),
// one Audio sentence, one line that says what the clip is ("Live-action drama, 16:9, 5 hard-cut shots, then a 1s held end frame"), the opening, the shots ("[0-2.5s] Shot 1: Close-up. …", "Camera: …"), the held end frame with its own time range, and one
// "Throughout:" paragraph for the rules that hold in every shot. Nothing of the scene is dropped: every line a shot block carries stays in it, every
// rule that belongs to this segment (wardrobe state, doors, mouths, positions, voices off screen) stays, only the fixed headings and the fixed
// sentences are replaced by the owner's shorter ones.
// Kept on purpose, read by other tools: "Requested duration: N seconds." (fitDuration), the "[a-bs]" time marks, "Dialogue:" with
// - Name, voice …: "line"  (DialogueLock / dialogue-lock.mjs, speech-timing.py, the dialogue density count), the "@ID = Name" reference lines.
// It runs on the delivered text after the budget pass (declared.mjs slimPrompt measures this form, so the 5,000 characters are counted here).

export const PROMPT_STYLE_SEP = 'sep';
export const sepStyleOn = (input) => String(input?.promptStyle ?? '') === PROMPT_STYLE_SEP;
/** the labels a delivered prompt in this layout carries, in this order (the export audit checks them as it checks the PAM section titles) */
export const SEP_LABELS = ['Audio:', 'Requested duration:', '[0-', 'Throughout:'];

const HEADING = /^[A-Z][A-Z ]+$/;
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const stop = (s) => { const t = clean(s); return !t ? '' : /[.!?:]$/.test(t) ? t : `${t}.`; };
const fmt = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10));

// the fixed sentences of the PAM blocks (protocol.mjs / declared.mjs, every form and every shortening level): the owner's sentences replace them
const FIXED = [
  /^Cinematic live-action micro-drama/,
  /^One readable expression per beat/, /^Each person's expression/, /^Performance:? one readable/i,
  /^Every shot is a static locked-off camera/, /^Use only the cuts, actions and speech/, /^Grounded cinematic framing/, /^Static camera unless/,
  /^Natural ambience only, no music or narration/, /^Natural diegetic ambience/, /^Each spoken line follows the voice direction/,
  /^Keep each reference's face, hair, body and complete outfit exactly/, /^No subtitles or overlaid text/, /^Maintain supplied prop identity/,
  /^Hold this (?:last )?shot to the (?:very )?end/,
  /^Authoritative /,
];
const fixed = (l) => FIXED.some((re) => re.test(clean(l)));

/** the sections of a PAM prompt: [{ title, lines }] (lines without the blank ones) */
function sectionsOf(text) {
  const out = [];
  let cur = { title: '', lines: [] };
  for (const raw of String(text).split('\n')) {
    if (HEADING.test(raw.trim()) && raw.trim().length > 3) { out.push(cur); cur = { title: raw.trim(), lines: [] }; continue; }
    if (raw.trim()) cur.lines.push(raw);
  }
  out.push(cur);
  return out.filter((s) => s.title || s.lines.length);
}

/** the shot blocks of TIMELINE: [{ from, to, lines }] and the held end frame { lines } */
function shotsOf(lines) {
  const shots = [];
  let hold = null;
  let cur = null;
  for (const l of lines) {
    const t = l.match(/^\[([\d.]+)-([\d.]+)s\]$/);
    if (t) { cur = { from: Number(t[1]), to: Number(t[2]), lines: [] }; shots.push(cur); continue; }
    if (/^\[final hold\]$/.test(l.trim())) { cur = null; hold = { lines: [] }; continue; }
    if (hold && !cur) { hold.lines.push(l); continue; }
    if (cur) cur.lines.push(l);
  }
  return { shots, hold };
}

/**
 * @param text  the delivered PAM prompt (after the declared names and the budget pass)
 * @returns the same prompt in the owner's layout
 */
export function sepStyle(text) {
  const secs = sectionsOf(text);
  const get = (title) => secs.find((s) => s.title === title)?.lines ?? [];
  const goal = get('GENERATION GOAL');
  const dur = Number(goal.join(' ').match(/Requested duration: (\d+(?:\.\d+)?) seconds/)?.[1] ?? 0);
  const binding = get('REFERENCE BINDING').filter((l) => !fixed(l));
  const state = get('SCENE STATE');
  const { shots, hold } = shotsOf(get('TIMELINE'));
  const out = [];

  // references and what each image is for
  const kinds = new Set(binding.map((l) => l.match(/^@(CHAR|LOC|PROP)-/)?.[1]).filter(Boolean));
  out.push(...binding);
  const use = [];
  if (kinds.has('CHAR')) use.push('person image: one person, one look, shown once; ignore its background');
  if (kinds.has('LOC')) use.push('place image: location only, no people');
  if (kinds.has('PROP')) use.push('object image: that object only');
  if (use.length) { const u = use.join('; '); out.push(`(${u[0].toUpperCase()}${u.slice(1)}; images are looks, not start frames.)`); }
  out.push('');

  // audio
  const audio = get('AUDIO');
  const voices = audio.filter((l) => !fixed(l) && !/^Scene ambience: /.test(l));
  const ambience = audio.find((l) => /^Scene ambience: /.test(l))?.replace(/^Scene ambience: /, '') ?? '';
  out.push(`Audio: dialogue and natural ambience only; no music or narration; each line spoken once, by its speaker. No subtitles; text on a prop or screen may appear.${voices.length ? ` ${voices.map(stop).join(' ')}` : ''}`);
  out.push('');

  // what the clip is, then the scene and the opening
  const holdSecs = dur && shots.length ? Math.max(0, Math.round((dur - shots[shots.length - 1].to) * 10) / 10) : 0;
  const n = shots.length;
  out.push(`Live-action drama, 16:9, ${n} hard-cut shot${n === 1 ? '' : 's'}${holdSecs > 0 && hold ? `, then a ${fmt(holdSecs)}s held end frame` : ''}. Requested duration: ${fmt(dur)} seconds.`);
  if (state.length) out.push(state.map(stop).join(' '));
  out.push('');

  // the shots
  shots.forEach((s, i) => {
    const size = s.lines.find((l) => /^Shot size: /.test(l))?.replace(/^Shot size: /, '') ?? '';
    const rest = s.lines.filter((l) => !/^Shot size: /.test(l));
    out.push(`[${fmt(s.from)}-${fmt(s.to)}s] Shot ${i + 1}: ${stop(size || 'Shot')}`);
    out.push(...rest); // "Camera position:" keeps its PAM label: the QA tools (seg-summary, show-cuts) and the selftest read it
    out.push('');
  });
  if (hold) {
    const last = shots[shots.length - 1];
    const from = last ? last.to : 0;
    const held = hold.lines.filter((l) => !fixed(l)).map((l) => l.replace(/^Held composition: /, '')).join(' ');
    out.push(`[${fmt(from)}-${fmt(dur || from + holdSecs)}s] Held end frame. Held composition: ${stop(held || 'the last shot held')} Same camera and people to the end; no new cut, action, speech or camera move.`);
    out.push('');
  }

  // throughout: every rule of this segment, in one paragraph
  const keep = (title) => get(title).filter((l) => !fixed(l));
  const rules = [...keep('PERFORMANCE'), ...keep('CAMERA'), ...keep('VISUAL'), ...keep('CONSTRAINTS')];
  out.push(`Throughout: static camera unless a shot names a move; only the shots, actions and speech written here; one readable expression per beat, matching the voice, no mugging; keep each reference's face, hair, body and outfit; never swap, merge or invent people.${rules.length ? ` ${rules.map(stop).join(' ')}` : ''}${ambience ? ` Ambience: ${stop(ambience)}` : ''} Real skin texture, natural real-time movement.`);
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
