// Small shared helpers. No dependencies.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, renameSync, copyFileSync, rmdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const exists = (p) => existsSync(p);
export const mkdirp = (p) => mkdirSync(p, { recursive: true });
export const readText = (p) => readFileSync(p, 'utf8').replace(/^﻿/, '');
export const readJSON = (p) => JSON.parse(readText(p));
export function writeText(p, s) { mkdirp(dirname(p)); writeFileSync(p, s, 'utf8'); }
export function writeJSON(p, o) { writeText(p, JSON.stringify(o, null, 2) + '\n'); }
// Adds one entry to a JSON object file that several runs of one film may write at once (`run --scene` of different scenes):
// the file is read again under a lock, so no run drops an entry another one saved meanwhile (resegment.json, 2026-12-25).
export function addEntry(p, key, value) {
  const lock = `${p}.lock`; const wait = new Int32Array(new SharedArrayBuffer(4)); let mine = false;
  for (let i = 0; i < 100 && !mine; i++) { try { mkdirSync(lock); mine = true; } catch { Atomics.wait(wait, 0, 0, 20); } } // a lock older than 2 s is a dead run's
  try { const all = { ...(existsSync(p) ? readJSON(p) : {}), [key]: value }; writeText(`${p}.${process.pid}.tmp`, JSON.stringify(all, null, 2) + '\n'); renameSync(`${p}.${process.pid}.tmp`, p); return all; } finally { try { rmdirSync(lock); } catch { /* gone */ } }
}
export const sha256 = (s) => createHash('sha256').update(s).digest('hex');
export const listDir = (p) => (existsSync(p) ? readdirSync(p) : []);
export function moveFile(from, to) { mkdirp(dirname(to)); renameSync(from, to); }
export function copyFile(from, to) { mkdirp(dirname(to)); copyFileSync(from, to); }
export { join };

// One run at a time on a film. A run reads the film's shared files (resegment.json, contracts, segment locks) when it
// starts and writes them back later: two at once undid each other's segment lengths and moved the same segments to
// stale/ twice (six writers on one film, 2026-12-30). The second waits; the lock of a process that is gone is taken over.
export function withRunLock(filmDir, fn, { wait = 600000, step = 200, say = console.error } = {}) {
  const p = join(filmDir, 'work', 'run.lock'); mkdirp(dirname(p));
  const until = Date.now() + wait; let told = false;
  const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
  for (;;) {
    try { writeFileSync(p, String(process.pid), { flag: 'wx' }); break; } catch (e) { if (!['EEXIST', 'EPERM', 'EBUSY'].includes(e.code)) throw e; }
    let pid = 0; let age = 0; try { pid = Number(readFileSync(p, 'utf8')); age = Date.now() - statSync(p).mtimeMs; } catch { /* just released */ }
    if (pid ? !alive(pid) : age > 10000) { rmSync(p, { force: true }); continue; }
    if (Date.now() > until) throw new Error(`another run (process ${pid || 'unknown'}) still holds ${p}. When no run is going, delete that file and run again.`);
    if (!told) { told = true; say(`waiting: another run of this film is going (process ${pid || 'starting'})`); }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, step);
  }
  try { return fn(); } finally { rmSync(p, { force: true }); }
}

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
  // A quotation closes after its end mark ("'Next year, Nessa.' So why ...?"): the sentence ends with the quote mark.
  return t.split(/(?<=[.!?…]["')]?)(?<!\b(?:Mr|Mrs|Ms|Dr|Det|Sgt|St)\.)\s+(?=["'(\p{Lu}\p{N}])/u).map((s) => s.trim()).filter(Boolean);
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
const TITLE = /^(Mr|Mrs|Ms|Miss|Dr|Det|Sgt|Officer|Aunt|Auntie|Uncle|Grandma|Grandpa|Pastor|Reverend|Rev|Deacon|Big|Little|Lil)\.?$/i;
// A person known only by what they do ("First Driver", "Bus Driver") is called by all of it: "First" or "Bus" names nobody.
const ORDER = /^(?:first|second|third|fourth|fifth|other|another|old|older|young|younger)$/i;
const ROLE = /^(?:driver|officer|cop|guard|nurse|doctor|clerk|waiter|waitress|cashier|teacher|student|reporter|lawyer|judge|manager|agent|guest|customer|neighbou?r|mourner|passenger|worker|man|woman|boy|girl|kid|lady)$/i;
export function callName(full, id) {
  const ws = String(full || '').split(/\s+/).filter(Boolean);
  if (!ws.length) return String(full || '');
  const idw = new Set(String(id || '').replace(/^[A-Z]+-/, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  if (ws.length > 1 && (ROLE.test(ws.at(-1)) || ORDER.test(ws[0])) && !TITLE.test(ws[0]) && ws.every((w) => idw.has(w.toLowerCase().replace(/[^a-z0-9]/g, '')))) return ws.join(' ');
  // Known only as somebody's relation ("Mr. Leroy's cousin"): all of it, never "Mr. cousin" (seven-days-to-save-main-street, 2026-12-25).
  if (ws.some((w, i) => /['’]s$/.test(w) && /^[a-z]/.test(ws[i + 1] || ''))) return ws.join(' ');
  const hit = ws.find((w) => idw.has(w.toLowerCase().replace(/[^a-z0-9]/g, '')));
  // A role named by a noun phrase ("Ops manager", "Court officer") is called by all of it, never by its first word
  // ("Ops's hand"; r040 the-last-key, 2026-12-10). A first name before a lower-case word is the same phrase.
  if ((hit ?? ws[0]) === ws[0] && ws.length > 1 && /^[a-z]/.test(ws[1])) return ws.join(' ');
  // A title is never a name on its own ("Mr. Reyes", id CHAR-MR-REYES, is never "Mr."): the title and the name after it.
  const name = hit || ws[0]; const k = ws.indexOf(name);
  // After a title comes the name the id carries ("Mrs. Odessa Whitfield", id CHAR-MRS-WHITFIELD, is "Mrs. Whitfield", as the
  // script calls her; r108, 2026-12-24), else the next word.
  const named = ws.slice(k + 1).find((w) => idw.has(w.toLowerCase().replace(/[^a-z0-9]/g, '')));
  if (TITLE.test(name) && ws[k + 1]) return `${name} ${named || ws[k + 1]}`;
  return name;
}
// Whether a noun phrase is said with a plural verb ("the bills are", "the stack of bills is", "the canvas is"): its head
// is the last word before the first preposition. One rule for every sentence the compiler writes about an object.
export function isPlural(noun) {
  const head = String(noun || '').split(/ (?:along|on|of|in|at|across|over|above|beside|behind|under|from|with|by)\b/i)[0].trim().split(/\s+/).pop() || '';
  return /[^s'’]s$/i.test(head) && !/(?:us|is)$|^(?:canvas|lens|gas|news|atlas|thermos)$/i.test(head);
}
// The place words a place phrase starts with ("at the desk"): one list for the contract, the camera and the compiler.
export const LOCATIVE = /^(on|onto|at|by|beside|near|in|inside|against|under|behind|before|outside|atop|over|above|below|across|along|between|next to|in front of)\b/i;
