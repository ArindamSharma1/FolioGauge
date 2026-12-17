#!/usr/bin/env node
// teach-a-flow lesson checker.
//
// Structure check, not a parser: it reads the lesson HTML as text and asserts
// the shell contract holds. Run it after building or updating a round:
//
//   node <skills-dir>/teach-a-flow/check_lesson.mjs writeup/<flow>-lesson.html
//
// Exit code 0 = the lesson matches the contract. 1 = at least one check failed.
// It never edits the file.

import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('usage: node check_lesson.mjs <lesson.html>');
  process.exit(2);
}

let src;
try {
  src = readFileSync(file, 'utf8');
} catch (e) {
  console.error(`cannot read ${file}: ${e.message}`);
  process.exit(2);
}

const results = [];
const fail = (msg, hint) => results.push({ ok: false, msg, hint });
const pass = (msg) => results.push({ ok: true, msg });
const warn = (msg, hint) => results.push({ ok: null, msg, hint });

// ---- helpers -------------------------------------------------------------

function opens(tagName) {
  const re = new RegExp(`<${tagName}\\b[^>]*>`, 'gi');
  return src.match(re) || [];
}

function attr(tag, name) {
  const re = new RegExp(`${name}\\s*=\\s*"([^"]*)"`, 'i');
  const m = tag.match(re);
  return m ? m[1] : null;
}

function classes(tag) {
  const c = attr(tag, 'class');
  return c ? c.split(/\s+/).filter(Boolean) : [];
}

const stripFolds = (s) => s.replace(/<details\b[\s\S]*?<\/details>/gi, '');
const countIn = (s, tag) => (s.match(new RegExp(`<${tag}\\b`, 'gi')) || []).length;

// ---- 1. self-contained document -----------------------------------------

if (!/^\s*<!doctype html>/i.test(src)) fail('missing <!doctype html>');
else pass('has a doctype');

const ext = src.match(/(?:src|href)\s*=\s*"https?:\/\//i);
if (ext) fail(`external asset reference: ${ext[0].slice(0, 60)}`, 'a lesson must open from file:// — inline everything');
else pass('no external src/href assets');

if (/@import\s+url\(\s*["']?https?:/i.test(src) || /url\(\s*["']?https?:/i.test(src)) {
  fail('external @import / url() asset', 'inline fonts and images');
} else pass('no external @import / url() assets');

if (opens('link').length > 0) warn('page uses <link>', 'self-contained pages should not need linked stylesheets');

// ---- 2. light theme only -------------------------------------------------

if (/prefers-color-scheme/i.test(src) || /data-theme\s*=/i.test(src)) {
  fail('dark-mode / theme switching found', 'light theme only, by decision');
} else pass('light theme only (no prefers-color-scheme / theme switch)');

// ---- 3. exactly one current round ----------------------------------------

const roundTags = opens('div').concat(opens('section')).filter((t) => classes(t).includes('round'));
const current = roundTags.filter((t) => classes(t).includes('current'));
if (current.length !== 1) {
  fail(`found ${current.length} elements with class "round current"`, 'exactly one current round, always first');
} else {
  pass('exactly one current round');
  const r = attr(current[0], 'data-round');
  if (!r || !/^\d+$/.test(r)) fail('current round has no numeric data-round');
  else pass(`current round data-round="${r}"`);
}

const round = attr(current[0] || '', 'data-round') || '1';

// ---- 4. questions block --------------------------------------------------

const qboxes = opens('div').filter((t) => classes(t).includes('qbox'));
if (qboxes.length === 0) {
  fail('no .qbox question blocks found');
} else {
  pass(`${qboxes.length} question box(es) present`);
}

let badQ = 0;
for (const q of qboxes) {
  const r = attr(q, 'data-round');
  const n = attr(q, 'data-q');
  if (!r || !n) { badQ++; continue; }
  if (String(r) !== String(round)) badQ++;
}
if (badQ > 0) fail(`${badQ} question box(es) missing data-round/data-q or off the current round`, 'each box needs data-round="N" data-q="M" of the current round');
else if (qboxes.length) pass('every question box is tagged with the current round and its own number');

const textareas = countIn(src, 'textarea');
if (textareas !== qboxes.length) {
  fail(`${textareas} <textarea> vs ${qboxes.length} .qbox`, 'one textarea per question box, no hidden extras');
} else if (qboxes.length) pass('one textarea per question box');

// Past rounds must not carry textareas, or Copy would re-collect old answers.
const outside = stripFolds(src);
const taOutside = countIn(outside, 'textarea');
if (taOutside !== textareas) {
  fail('a <textarea> sits inside a folded past round', 'past answers are read-only .answer blocks, never textareas');
} else pass('no textareas hidden inside past-round folds');

// ---- 5. copy/download scoping --------------------------------------------

if (!/\.qbox\[data-round/.test(src)) {
  fail('questions script is not scoped with .qbox[data-round…]', 'copy must collect the current round only');
} else pass('copy scoped to the current round');

if (!/':r'/.test(src) || !/':q'/.test(src)) {
  fail('localStorage key does not use the r<round>:q<n> scheme', 'keys must be PAGE:r<round>:q<n>');
} else pass('localStorage keys use the PAGE:r<round>:q<n> scheme');

if (!/downloadBtn/.test(src)) warn('no Download answers button', 'optional, but it removes clipboard failures');

// ---- 6. diagrams ---------------------------------------------------------

const svgs = opens('svg');
if (svgs.length === 0) {
  warn('no inline SVG diagram on the page', 'a round usually has one picture');
} else {
  const bad = svgs.filter((t) => !/role\s*=\s*"img"/i.test(t) || !/aria-label\s*=\s*"[^"]+"/i.test(t));
  if (bad.length) fail(`${bad.length} <svg> missing role="img" or aria-label`, 'label every diagram for screen readers');
  else pass(`${svgs.length} diagram(s) labelled`);
}

// ---- 7. anchors resolve --------------------------------------------------

const ids = new Set((src.match(/\bid\s*=\s*"([^"]+)"/gi) || []).map((s) => s.replace(/.*"([^"]+)".*/, '$1')));
const anchorHrefs = [...src.matchAll(/href\s*=\s*"#([^"]+)"/gi)].map((m) => m[1]);
const dangling = [...new Set(anchorHrefs)].filter((h) => !ids.has(h));
if (dangling.length) fail(`anchor(s) point at missing ids: ${dangling.join(', ')}`, 'every #link needs a matching id');
else if (anchorHrefs.length) pass('all anchor links resolve to an id');

// ---- 8. required furniture ----------------------------------------------

if (!/class="foot"/.test(src)) fail('no .foot footer');
else pass('has a footer');

const title = src.match(/<title>([\s\S]*?)<\/title>/i);
if (!title || !title[1].trim()) fail('empty or missing <title>');
else if (/^writeup$/i.test(title[1].trim())) fail('<title> is still "Writeup"');
else pass(`title set ("${title[1].trim()}")`);

// ---- report --------------------------------------------------------------

console.log(`\n${file}\n`);
for (const r of results) {
  const mark = r.ok === true ? 'PASS' : r.ok === false ? 'FAIL' : 'WARN';
  console.log(`  [${mark}] ${r.msg}`);
  if (r.hint && r.ok !== true) console.log(`         ${r.hint}`);
}
const failed = results.filter((r) => r.ok === false).length;
console.log(`\n${results.length - failed - results.filter((r) => r.ok === null).length} passed, ${failed} failed, ${results.filter((r) => r.ok === null).length} warning(s)\n`);
process.exit(failed ? 1 : 0);
