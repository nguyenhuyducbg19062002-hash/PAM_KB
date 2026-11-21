// Door rule (omni-prompt/4, pinned by input.doorRule from source/door-rule.json).
// Why: renders of KB Hà Tập 3 — doors opened by themselves before anyone reached them, people walked through a closed door, a door shut
// before the person was through, and no hand was seen on the handle. A door is a bounded action: it is moved by a hand at its handle,
// it is open before anyone passes, it closes only after they are through. The plan writes that per situation (who, which hand, push or
// pull, how far); this gate refuses a door sentence that leaves any of it to the model. An input without the pin is gated as before.

export const doorRuleOn = (input) => Number(input?.doorRule) >= 1;

export const DOOR_RULE =
  'DOORS: a door moves only when the hand written in the TIMELINE pushes or pulls it at its handle; it is open before anyone passes through it and closes only after they are through. Nobody passes through a closed door.';

const DOOR = String.raw`(?:double |glass |front |rear |car |studio |study |bedroom |boardroom |side |back )?doors?\b(?!way|step|man|frame)`;
const OPEN_ACT = new RegExp(String.raw`\b(?:opens|opening|pushe?s?|pushing|pulls?|pulling|shoves?|throws?|swings?|eases?|draws?\s+[^.;]{0,15}open|tugs?|unlatch(?:es)?)\b[^.;]{0,40}?\b${DOOR}|\b${DOOR}[^.;]{0,12}?\b(?:opens|swings?\s+(?:open|in|inward|out|outward|wide)|bursts?\s+open|flies\s+open|is\s+(?:shoved|pushed|thrown|pulled|opened)|gives\s+way)`, 'i');
const CLOSE_ACT = new RegExp(String.raw`\b(?:closes|closing|shuts|shutting|slams|slamming|draws?\s+[^.;]{0,15}shut|pulls?\s+[^.;]{0,15}shut|pushe?s?\s+[^.;]{0,15}shut)\b[^.;]{0,30}?\b${DOOR}|\b${DOOR}[^.;]{0,12}?\b(?:closes|shuts|swings?\s+(?:shut|closed)|clicks?\s+shut|slams?|falls?\s+shut)`, 'i');
const PASS = new RegExp(String.raw`\b(?:walks?|steps?|stepping|comes?|coming|goes|going|strides?|hurries|runs?|slips?|leads?|follows?|enters?|entering|exits?|leaves?|leaving|crosses|bursts?|passes|sweeps?)\b[^.;]{0,40}?\b(?:in|out|through|into|inside|out of)\b[^.;]{0,25}?\b(?:${DOOR}|threshold|doorway)|\bover the threshold\b|\bthrough the (?:open )?${DOOR}`, 'i');
const AGENT = /@CHAR-[A-Z0-9-]+|\b(?:he|she|they|the (?:butler|servant|guard|bodyguard|henchm[ae]n|driver|assistant|investigator|officer|aide|maid|staff|man|woman|waiter|attendant)s?)\b/i;
const UNSEEN_AGENT = /\b(?:from (?:the )?(?:other side|outside|inside|the corridor|the hall)|by (?:someone|a hand) (?:unseen|out of (?:the )?frame|off frame)|off frame|out of the frame|on its closer|its closer)\b/i;
const HANDLE = /\b(?:handles?|knob|lever|push bar|pull bar|latch|edge of the door|door edge|door's edge|grip on the door)\b/i;
const ALREADY_OPEN = /\b(?:open|opened|held open|standing open|already open|doorway|wide open|ajar)\b[^.;]{0,20}\b(?:doors?|doorway)?|\bthrough the doorway\b/i;
const OFFSCREEN_SOUND = /\b(?:noise|sound|heard|beyond the alley|in the street beyond|off frame|out of the frame)\b/i;
const MID_DOOR = /\b(?:half-open|half open|ajar|swinging|mid-step|halfway through|stepping through|reaching for the (?:handle|door))\b/i; // standing still in an open doorway is a held state, not a passage

const sentences = (text) => String(text ?? '').split(/(?<=[.;!?])\s+/).map((s) => s.trim()).filter(Boolean);

/** Door problems of one cut: [message] without the cut id. */
export function doorIssues(cut) {
  const out = [];
  const action = String(cut?.action ?? '');
  const ss = sentences(action);
  let opened = false;
  let passed = false;
  for (const s of ss) {
    if (OFFSCREEN_SOUND.test(s)) continue; // a door only heard beyond the frame is a sound, not an action on screen
    const o = OPEN_ACT.exec(s);
    const c = CLOSE_ACT.exec(s);
    const p = PASS.exec(s);
    const short = s.length > 90 ? `${s.slice(0, 87)}…` : s;
    if (o) {
      const selfMoving = /\b(?:opens?|swings?|bursts?|flies|gives\s+way)\b/i.test(o[0]) && new RegExp(`\\b${DOOR}`, 'i').test(o[0].split(/\s+/).slice(0, 4).join(' ')) && !AGENT.test(s.slice(0, o.index)) && !/\bby\b/i.test(s.slice(o.index));
      if (selfMoving && !UNSEEN_AGENT.test(s)) out.push(`the door opens by itself ("${short}") — write whose hand opens it at the handle, or that it is opened from the other side by someone out of the frame`);
      else if (!UNSEEN_AGENT.test(s) && !HANDLE.test(s)) out.push(`a door is opened with no hand on its handle ("${short}") — name the hand and the handle (or push bar / edge) at the moment of contact`);
      if (p && p.index < o.index) out.push(`someone passes the door before it is opened ("${short}") — open it first, then pass`);
      opened = true;
    }
    if (p) {
      if (!opened && !o && !ALREADY_OPEN.test(s) && !ss.some((x) => ALREADY_OPEN.test(x) && ss.indexOf(x) < ss.indexOf(s))) out.push(`someone passes a door that nobody opens and that is not said to stand open ("${short}") — write who opens it at the handle, or that it already stands open`);
      passed = true;
    }
    if (c) {
      const agentless = !AGENT.test(s.slice(0, c.index)) && !UNSEEN_AGENT.test(s);
      if (p && c.index < p.index && !/\bbehind\b/i.test(s.slice(0, p.index))) out.push(`the door closes before the person is through ("${short}") — pass first, then close`);
      if (agentless && !/\bbehind\b/i.test(s)) out.push(`the door closes by itself ("${short}") — write whose hand closes it, or that it swings shut behind the person on its closer`);
      else if (!agentless && !HANDLE.test(s) && !/\bbehind (?:him|her|them)\b/i.test(s)) out.push(`a door is closed with no hand on its handle ("${short}") — name the hand and the handle`);
    }
  }
  return out;
}

/** A segment must not end in the middle of a door passage (the next video would replay it). */
export function doorBoundaryIssues(seg) {
  const end = String(seg?.endState ?? '');
  const hold = String((seg?.cuts ?? []).at(-1)?.endHold?.state ?? '');
  const t = `${end} ${hold}`;
  return MID_DOOR.test(t) && new RegExp(DOOR, 'i').test(t) ? [`the segment ends in the middle of a door passage ("${t.trim().slice(0, 90)}") — end it before the hand reaches the door or after the person is through and the door is shut or left open`] : [];
}

/** Segments with a door event carry the DOOR rule in CONSTRAINTS. */
export const hasDoorEvent = (seg) => (seg?.cuts ?? []).some((c) => sentences(c?.action).some((s) => OPEN_ACT.test(s) || CLOSE_ACT.test(s) || PASS.test(s)));
