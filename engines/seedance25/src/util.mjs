// Small shared helpers. No dependencies.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, renameSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const exists = (p) => existsSync(p);
export const mkdirp = (p) => mkdirSync(p, { recursive: true });
export const readText = (p) => readFileSync(p, 'utf8').replace(/^﻿/, '');
export const readJSON = (p) => JSON.parse(readText(p));
export function writeText(p, s) { mkdirp(dirname(p)); writeFileSync(p, s, 'utf8'); }
export function writeJSON(p, o) { writeText(p, JSON.stringify(o, null, 2) + '\n'); }
export const sha256 = (s) => createHash('sha256').update(s).digest('hex');
export const listDir = (p) => (existsSync(p) ? readdirSync(p) : []);
export function moveFile(from, to) { mkdirp(dirname(to)); renameSync(from, to); }
export function copyFile(from, to) { mkdirp(dirname(to)); copyFileSync(from, to); }
export { join };

// Typographic quotes and whitespace are normalised before any verbatim comparison.
export const norm = (s) => String(s ?? '')
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
  .replace(/\s+/g, ' ').trim();

// Word count used for speech timing: whitespace-separated tokens that contain a letter or digit.
export const words = (s) => norm(s).split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

// Sentence split at . ! ? followed by space and an uppercase letter, digit or quote.
export function sentences(text) {
  const t = norm(text);
  if (!t) return [];
  // A title before a name ("We're your first, Mr. Wright?") ends no sentence.
  return t.split(/(?<=[.!?…])(?<!\b(?:Mr|Mrs|Ms|Dr|Det|Sgt|St)\.)\s+(?=["'(\p{Lu}\p{N}])/u).map((s) => s.trim()).filter(Boolean);
}

export const speechSeconds = (w, wps) => Math.round((w / wps) * 10) / 10;

const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];
export const numberWord = (n) => NUM[n] ?? String(n);

export function sentenceEnd(s) {
  const t = norm(s);
  if (!t) return '';
  return /[.!?…]$/.test(t) ? t : t + '.';
}
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function joinNames(names) {
  if (names.length <= 1) return names.join('');
  return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
}

export const issue = (rule, where, msg) => ({ rule, where, msg });

// The name a person is called by in a short direction ("Harold: eyes down."). A character id is made from the script's
// own speaker label (CHAR-HAROLD from **HAROLD**), so the call name is the first word of the full name that the id
// carries; a title or a first name the script never uses ("Deacon Harold Pierce", id CHAR-HAROLD) is skipped. With no
// such word (an id made another way) it is the first word, as before.
const TITLE = /^(Mr|Mrs|Ms|Miss|Dr|Det|Sgt|Officer|Aunt|Auntie|Uncle|Grandma|Grandpa|Pastor|Reverend|Rev|Deacon)\.?$/i;
export function callName(full, id) {
  const ws = String(full || '').split(/\s+/).filter(Boolean);
  if (!ws.length) return String(full || '');
  const idw = new Set(String(id || '').replace(/^[A-Z]+-/, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  const hit = ws.find((w) => idw.has(w.toLowerCase().replace(/[^a-z0-9]/g, '')));
  // A role named by a noun phrase ("Ops manager", "Court officer") is called by all of it, never by its first word
  // ("Ops's hand"; r040 the-last-key, 2026-12-10). A first name before a lower-case word is the same phrase.
  if ((hit ?? ws[0]) === ws[0] && ws.length > 1 && /^[a-z]/.test(ws[1])) return ws.join(' ');
  // A title is never a name on its own ("Mr. Reyes", id CHAR-MR-REYES, is never "Mr."): the title and the name after it.
  const name = hit || ws[0]; const k = ws.indexOf(name);
  if (TITLE.test(name) && ws[k + 1]) return `${name} ${ws[k + 1]}`;
  return name;
}
// Whether a noun phrase is said with a plural verb ("the bills are", "the stack of bills is", "the canvas is"): its head
// is the last word before the first preposition. One rule for every sentence the compiler writes about an object.
export function isPlural(noun) {
  const head = String(noun || '').split(/ (?:along|on|of|in|at|across|over|above|beside|behind|under|from|with|by)\b/i)[0].trim().split(/\s+/).pop() || '';
  return /[^s'’]s$/i.test(head) && !/(?:us|is)$|^(?:canvas|lens|gas|news|atlas)$/i.test(head);
}
// The place words a place phrase starts with ("at the desk"): one list for the contract, the camera and the compiler.
export const LOCATIVE = /^(on|onto|at|by|beside|near|in|inside|against|under|behind|before|outside|atop|over|above|below|across|along|between|next to|in front of)\b/i;
