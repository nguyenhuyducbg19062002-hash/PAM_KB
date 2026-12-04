// Export boundary for the Omni prompt set: ONE SEGMENT = ONE PROMPT = ONE PHYSICAL LINE.
//
// INTERNAL representation  the compiler's multiline prompt (LF, blank lines between the nine sections). It stays that way in
//                          video-full/NNN/prompt.txt, in the gates and in the round-trip audit.
// EXPORT representation    flattenPrompt(prompt): every CRLF / LF / CR (and every blank line) becomes ONE space, whitespace runs
//                          collapse to one space, the ends are trimmed. Nothing is escaped (no backslash-n), nothing is removed: the nine
//                          section labels stay in the text, inline, in order. Used for assets/all-video-prompts.txt (one line per
//                          prompt, no header / separator / blank line / comment) and for the prompt cell of all-video-prompts.xlsx.
//
// The compiler never writes a run of spaces, a tab or a line break inside a dialogue line (checked by the audit), so collapsing whitespace
// cannot alter any spoken text.

export const FLAT_SCHEME = 'omni-flat-line/1';

/** multiline internal prompt -> single physical line. */
export const flattenPrompt = (prompt) => String(prompt).replace(/\r\n|\r|\n/g, ' ').replace(/\s{2,}/g, ' ').trim();

/** True when `text` holds nothing a line splitter (LF, CR, VT, FF, FS/GS/RS, NEL, U+2028/2029) would break on. */
export const isSinglePhysicalLine = (text) => ![...String(text)].some((ch) => [0x0a, 0x0b, 0x0c, 0x0d, 0x1c, 0x1d, 0x1e, 0x85, 0x2028, 0x2029].includes(ch.charCodeAt(0)));

/** [{ prompt }] (internal multiline prompts) -> TXT text: exactly one line per prompt, one final LF. */
export function encodeFlatLines(prompts) {
  const lines = prompts.map(flattenPrompt);
  lines.forEach((l, i) => {
    if (!l) throw new Error(`prompt ${i + 1} is empty`);
    if (!isSinglePhysicalLine(l)) throw new Error(`prompt ${i + 1} still contains a line-break character after flattening`);
  });
  return `${lines.join('\n')}\n`;
}

/** TXT text -> the physical lines (throws unless the file is exactly N non-empty lines + one final LF). */
export function decodeFlatLines(raw) {
  if (!raw.endsWith('\n') || raw.endsWith('\n\n')) throw new Error('file must end with exactly one newline');
  const lines = raw.slice(0, -1).split('\n');
  lines.forEach((l, i) => { if (!l.trim()) throw new Error(`line ${i + 1} is empty`); });
  return lines;
}
