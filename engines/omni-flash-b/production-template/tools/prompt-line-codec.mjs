// One Omni prompt <-> one physical TXT line. Deterministic and lossless (round-trips any string).
//
// Scheme "omni-line/1":
//   backslash -> two backslashes   (a literal backslash, or a literal backslash-n, in the content is never ambiguous)
//   LF  -> backslash n             (the logical structure of the multiline prompt is kept)
//   CR  -> backslash r
//   code points 0x0B 0x0C 0x1C 0x1D 0x1E 0x85 0x2028 0x2029 -> backslash u + 4 hex digits
//     (extra characters that Python str.splitlines() and similar splitters treat as line breaks;
//      `file.split("\n")` and `splitlines()` therefore both return exactly one element per prompt)
// Everything else, including all other Unicode and punctuation, passes through unchanged.

const BREAK_CODES = [0x0b, 0x0c, 0x1c, 0x1d, 0x1e, 0x85, 0x2028, 0x2029];
const EXTRA_BREAKS = new Map(BREAK_CODES.map((c) => [String.fromCharCode(c), `\\u${c.toString(16).padStart(4, '0')}`]));
const BREAK_SET = new Set([0x0a, 0x0d, ...BREAK_CODES]);

export function encodePromptLine(prompt) {
  let out = '';
  for (const ch of String(prompt)) {
    if (ch === '\\') out += '\\\\';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else out += EXTRA_BREAKS.get(ch) ?? ch;
  }
  return out;
}

export function decodePromptLine(line) {
  let out = '';
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch !== '\\') { out += ch; continue; }
    const n = line[i + 1];
    if (n === '\\') { out += '\\'; i += 1; }
    else if (n === 'n') { out += '\n'; i += 1; }
    else if (n === 'r') { out += '\r'; i += 1; }
    else if (n === 'u' && /^[0-9a-f]{4}$/.test(line.slice(i + 2, i + 6))) { out += String.fromCharCode(parseInt(line.slice(i + 2, i + 6), 16)); i += 5; }
    else throw new Error(`invalid escape at offset ${i}: ${JSON.stringify(line.slice(i, i + 6))}`);
  }
  return out;
}

/** True when `text` contains nothing that a line splitter would break on. */
export const isSinglePhysicalLine = (text) => ![...String(text)].some((ch) => BREAK_SET.has(ch.charCodeAt(0)));

/** Number of line-break units a splitter that honours every break character above would see (CRLF counts once). */
export function countLineBreaks(text) {
  let n = 0;
  const s = String(text);
  for (let i = 0; i < s.length; i += 1) {
    const code = s.charCodeAt(i);
    if (code === 0x0d && s.charCodeAt(i + 1) === 0x0a) i += 1;
    if (BREAK_SET.has(code)) n += 1;
  }
  return n;
}

export const SCHEME_NAME = 'omni-line/1';
