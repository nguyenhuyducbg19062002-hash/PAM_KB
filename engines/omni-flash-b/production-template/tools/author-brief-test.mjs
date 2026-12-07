#!/usr/bin/env node
// The author brief stays short and keeps every hard constraint. Reads the template, writes nothing.
//   node tools/author-brief-test.mjs

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REFS = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'production', 'seedance', 'shuohao-skills', 'skills', 'seedance-production', 'references');
const brief = readFileSync(join(REFS, 'author-brief.template.md'), 'utf8');
const perf = readFileSync(join(REFS, 'performance.md'), 'utf8');
let checks = 0;
const failures = [];
const ok = (cond, msg) => { checks += 1; if (!cond) failures.push(msg); };

const BEFORE = 33197; // bytes of the template before it was split (2026-11-07)
const size = Buffer.byteLength(brief);
ok(size <= BEFORE * 0.6, `the brief is at least 40 percent shorter than before: ${size} of ${BEFORE} bytes`);

for (const k of ['{{WORKSPACE}}', '{{WORKSPACE_FWD}}', '{{SKILL_REFS}}', '{{FILM}}']) ok(brief.includes(k), `the brief keeps the placeholder ${k}`);

// every hard constraint: the words an author must meet
const CONSTRAINTS = [
  ['tags', '@CHAR-'], ['names and aliases', 'name or alias'], ['identity', 'reference image'], ['outfit', 'outfit'], ['no quotes', 'No quotes'], ['no digits', 'No digits'],
  ['banned words', 'does not blink'], ['refused performance words', 'barely reacts'], ['identity leak', 'identity-profile-leak'], ['text on props', 'Text on screens'],
  ['no padding', 'no-padding'], ['seven images', 'at most 7 images'], ['split', 'split: true'], ['split minimum', '1.2s'], ['hold share', '40%'], ['action with line', 'action-with-line'],
  ['frame cast', 'partial: true'], ['off frame', 'out of the frame'], ['three people', 'At most 3 people'], ['over the shoulder', "over @CHAR-X's left shoulder"], ['everyone in the room', 'Everyone in the room'],
  ['scene presence', 'source/scene-presence.json'], ['prop persistence', 'source/prop-persistence.json'], ['continuity', 'clause by clause'], ['endState names everyone', 'EVERY character and prop'],
  ['opening', 'OPENING'], ['seats', 'rear seat'], ['one target', 'ONE target'], ['sides', 'Sides, behind and reverse'], ['behind a face', 'NOT looking at'], ['left right', 'Left / right'],
  ['held image', 'endHold.state'], ['hold words', 'look up/down/away'], ['hold length', '1.5s'], ['end hold match', 'end-hold-match'], ['chain', 'stimulus → reaction → shift → response'],
  ['inner life', 'NOUN PHRASES'], ['want', 'starts with "to"'], ['levels', 'within 1 of'], ['steady', 'steady because'], ['delivery', 'dialogueDelivery'], ['delivery facets', 'AUDIBLE dimensions'],
  ['voice acoustics', 'voiceAcoustics'], ['routing', 'INTERNAL_VOICE'], ['mouths', 'silently talking'], ['static cut', 'following, panning, pushing'], ['camera move', 'at least eight words'],
  ['set-up', "setup: 'new'"], ['purpose', 'purpose'], ['turn', 'turn: <beat>'], ['cut reason', 'cutReason'], ['locked skeleton', 'Locked skeleton'], ['no invention', 'do not invent plot'], ['decision needed', 'DECISION NEEDED'],
  ['camera sentence', 'The camera shows only'], ['bare sound', 'THUD'], ['check loop', '--check'],
];
for (const [what, words] of CONSTRAINTS) ok(brief.includes(words), `the brief keeps the constraint "${what}": ${words}`);

// nothing in the brief asks for a quota
ok(!/at least (?:one|two|three) (?:move|moving|angle|wide|close)/i.test(brief), 'the brief sets no minimum of moves or angles');
ok(/Nothing here counts angles/.test(brief), 'the brief says nothing counts angles');

// guidance that left the brief is in the reference
for (const [where, words] of [['scene direction', '## Scene direction'], ['action and line', 'Action and line together'], ['depth', 'Depth is a distance'], ['frame cast', '## Who is in the frame'], ['seats', '## Where people are, cut by cut'], ['sides', '## Sides, behind and reverse'], ['room', '## Everyone in the room'], ['together', '## People who stand together'], ['props', '## Props that stay in place'], ['inner', '## Inner life'], ['camera', '## The camera is a written choice'], ['rhythm', '## Rhythm']]) ok(perf.includes(words), `performance.md holds ${where}`);

if (failures.length) { console.log(`AUTHOR BRIEF TEST FAILED — ${failures.length} of ${checks}`); for (const f of failures) console.log(`  FAIL ${f}`); process.exit(1); }
console.log(`AUTHOR BRIEF TEST PASSED — ${checks} assertions (${size} bytes, ${Math.round(100 - (100 * size) / BEFORE)} percent shorter)`);
