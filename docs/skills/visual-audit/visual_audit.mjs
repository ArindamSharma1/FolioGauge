// Usage: node visual_audit.mjs <page.html|url> <outdir>
// Screenshots a page at desktop and phone width (folds closed, then open) and prints layout defects.
import { createRequire } from 'module';
import { execSync } from 'child_process';
import os from 'os';
import path from 'path';
import fs from 'fs';

// Playwright is found in $PLAYWRIGHT_DIR, else the current project's node_modules, else a private
// cache that the first run fills (~/.cache/visual-audit). Nothing is installed into the project.
const CACHE = path.join(os.homedir(), '.cache', 'visual-audit');
function loadPlaywright() {
  const bases = [process.env.PLAYWRIGHT_DIR, process.cwd(), CACHE].filter(Boolean);
  for (const base of bases) {
    try { return createRequire(path.join(base, 'package.json'))('playwright'); } catch {}
  }
  fs.mkdirSync(CACHE, { recursive: true });
  console.error(`playwright not found in ${bases.join(', ')}; installing it into ${CACHE} (first run only)`);
  execSync(`npm install --silent --no-save --prefix "${CACHE}" playwright@1`, { stdio: 'inherit' });
  return createRequire(path.join(CACHE, 'package.json'))('playwright');
}
const { chromium } = loadPlaywright();

const [target, outdir] = process.argv.slice(2);
if (!target || !outdir) { console.error('usage: node visual_audit.mjs <page|url> <outdir>'); process.exit(2); }
const url = /^https?:|^file:/.test(target) ? target : 'file://' + path.resolve(target);
fs.mkdirSync(outdir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch()).catch((e) => {
  console.error(`no browser for playwright: install Google Chrome, or run "npx playwright install chromium"\n${e.message}`);
  process.exit(1);
});
const report = [];
const scores = [];
for (const [name, width] of [['desktop', 1280], ['phone', 390]]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  await page.goto(url);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${outdir}/${name}-first-screen.png` });
  await page.screenshot({ path: `${outdir}/${name}-closed.png`, fullPage: true });
  const r = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth, out = [];
    if (document.documentElement.scrollWidth > vw) out.push(`page scrolls sideways: ${document.documentElement.scrollWidth}px wide in a ${vw}px viewport`);
    for (const el of document.querySelectorAll('body *')) {
      const b = el.getBoundingClientRect();
      if (b.width && b.right > vw + 1 && !el.closest('pre,.tablewrap,.cmd,.diagram')) { out.push(`overflows right: <${el.tagName.toLowerCase()} class="${el.className}"> "${(el.textContent||'').trim().slice(0,50)}"`); }
    }
    for (const s of document.querySelectorAll('summary')) {
      const kids = [...s.children].filter(c => getComputedStyle(c).display !== 'none');
      const tops = new Set(kids.map(c => Math.round(c.getBoundingClientRect().top)));
      if (getComputedStyle(s).display.includes('flex') && kids.length && s.childNodes.length > kids.length) out.push(`summary laid out as flex columns: "${s.textContent.trim().slice(0,60)}"`);
    }
    for (const el of document.querySelectorAll('p,li,summary,td')) {
      if (el.matches('.refs,.foot')) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 13 && el.textContent.trim().length > 40) { out.push(`small body text ${fs}px: "${el.textContent.trim().slice(0,50)}"`); }
    }

    // ---- reading checks: each is an observation the owner made about a page that read badly ----
    const pen = [];
    const add = (pts, why) => pen.push([pts, why]);
    const txt = el => (el.innerText || el.textContent || '').trim();
    const visible = el => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
    const H = window.innerHeight;
    const closedH = document.documentElement.scrollHeight;
    if (closedH > 3.2 * H) add(Math.min(3, Math.round((closedH / H - 3) )), `closed page is ${(closedH / H).toFixed(1)} screens tall; aim for about three (use tabs and accordions)`);
    // line length
    let longLines = 0;
    for (const el of document.querySelectorAll('p,li,summary,td,.row-summary,dd')) {
      if (!visible(el) || txt(el).length < 90) continue;
      const fsz = parseFloat(getComputedStyle(el).fontSize);
      const ch = el.getBoundingClientRect().width / (fsz * 0.5);
      if (ch > 95) longLines++;
    }
    if (longLines) add(longLines > 5 ? 2 : 1, `${longLines} text blocks run wider than about 90 characters a line`);
    // tabs that wrap, tabs + filters together
    for (const tl of document.querySelectorAll('[role=tablist], .tabs')) {
      const kids = [...tl.children].filter(visible);
      const tops = new Set(kids.map(c => Math.round(c.getBoundingClientRect().top)));
      const horizontal = kids.length > 1 && Math.round(kids[0].getBoundingClientRect().top) === Math.round(kids[1].getBoundingClientRect().top);
      if (horizontal && tops.size > 1) add(2, 'tab labels wrap onto more than one row, so they stop reading as tabs');
      const sec = tl.closest('section') || document.body;
      if (sec.querySelector('select, .filters')) add(2, 'a section has both tabs and filters over the same list');
    }
    // codes that need a legend
    const codeBadges = [...document.querySelectorAll('span,a,b,i,em')].filter(e => visible(e) && /^\d{1,2}$/.test(txt(e)) && e.children.length === 0 && !e.closest('table,pre,code,svg'));
    if (codeBadges.length >= 3) add(2, `${codeBadges.length} bare numbers used as codes (e.g. a red "2"); write the words instead`);
    // code identifiers where the reader starts
    let codeLead = 0;
    for (const el of document.querySelectorAll('h1,h2,h3,summary')) if (visible(el) && el.querySelector('code')) codeLead++;
    if (codeLead) add(codeLead > 3 ? 2 : 1, `${codeLead} headings or fold titles contain code identifiers`);
    // same bold lead-in repeated down the left edge
    const leads = {};
    for (const el of document.querySelectorAll('p > strong:first-child, li > strong:first-child')) if (visible(el)) { const k = txt(el); leads[k] = (leads[k] || 0) + 1; }
    for (const [k, n] of Object.entries(leads)) if (n > 6) add(1, `the label "${k}" starts ${n} visible lines; the left edge says nothing`);
    // many identical boxes at one level
    const groups = new Map();
    for (const el of document.querySelectorAll('details, .card')) { if (!visible(el)) continue; const key = el.parentElement; groups.set(key, (groups.get(key) || 0) + 1); }
    for (const n of groups.values()) if (n > 12) { add(2, `${n} identical boxes in one list; group them into a few themes`); break; }
    // numbers packed into prose
    let numberWalls = 0;
    for (const el of document.querySelectorAll('p')) if (visible(el) && (txt(el).match(/\$?\d[\d,.]*\s*(%|s\b|k\b|tokens|ms)?/g) || []).length > 6) numberWalls++;
    if (numberWalls) add(1, `${numberWalls} paragraphs carry more than six numbers; use a table or bars`);
    // type: too many sizes, mono for prose
    const sizes = new Set();
    for (const el of document.querySelectorAll('h1,h2,h3,h4,p,li,summary,td,th,label,button,a')) if (visible(el) && txt(el)) sizes.add(Math.round(parseFloat(getComputedStyle(el).fontSize)));
    if (sizes.size > 6) add(1, `${sizes.size} different text sizes; keep to about four`);
    let monoProse = 0;
    for (const el of document.querySelectorAll('p,li,h2,h3,summary,label,.kicker,.chip')) {
      // short mono labels, chips and the refs line of paths are the house style; sentences are not
      if (!visible(el) || el.closest('pre,code') || el.matches('.refs,.foot')) continue;
      if (/mono|courier|menlo|consolas/i.test(getComputedStyle(el).fontFamily) && txt(el).split(/\s+/).length > 4) monoProse++;
    }
    if (monoProse) add(1, `${monoProse} labels or sentences set in monospace; mono is for code and paths`);
    const isMono = el => /mono|courier|menlo|consolas/i.test(getComputedStyle(el).fontFamily);
    const bodyP = [...document.querySelectorAll('p')].find(e => visible(e) && !isMono(e) && txt(e).split(/\s+/).length > 8);
    if (bodyP && parseFloat(getComputedStyle(bodyP).fontSize) < 15) add(1, 'body text is under 15px');
    // words that point elsewhere instead of carrying meaning
    const body = document.body.innerText;
    const pointers = body.match(/\b(see above|see below|the (section|table|list|tab) (above|below)|the next tab|(step|finding|proposal|item) \d+|details under)\b/gi) || [];
    if (pointers.length) add(Math.min(2, pointers.length), `${pointers.length} positional references (${[...new Set(pointers)].slice(0,3).join(', ')}); say what the thing is`);
    // diary and history
    if (/\bUpdated\b.{0,40}\b(20\d\d|morning|evening)\b|\bBefore:/.test(body)) add(2, 'the page keeps its own history ("Updated …" or "Before:"); rewrite to the current state');
    // grading words and X-not-Y
    const grading = body.match(/\b(robust|comprehensive|crucial|seamless|leverag\w*|utiliz\w*|honest picture|keystone)\b/gi) || [];
    if (grading.length) add(1, `grading words: ${[...new Set(grading)].slice(0,4).join(', ')}`);
    const xnoty = body.match(/\b\w+, not \w+\b/g) || [];
    if (xnoty.length > 1) add(1, `${xnoty.length} "X, not Y" constructions`);
    // a legend that explains how to read a picture
    if (/\b(each box is|a blue (top )?edge means|the red numbers)\b/i.test(body)) add(1, 'a paragraph explains how to read a diagram; the diagram should explain itself');
    const score = Math.max(0, 10 - pen.reduce((a, [p]) => a + p, 0));
    const words = t => (t.match(/\S+/g) || []).length;
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll('details > :not(summary), style, script').forEach(n => n.remove());
    return { score, pen, out: [...new Set(out)].slice(0, 25), closedWords: words(clone.innerText || clone.textContent), folds: document.querySelectorAll('details').length, height: document.documentElement.scrollHeight };
  });
  await page.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
  r.allWords = await page.evaluate(() => (document.body.innerText.match(/\S+/g) || []).length);
  r.openHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.screenshot({ path: `${outdir}/${name}-open.png`, fullPage: true });
  report.push(`${name} (${width}px): ${r.folds} folds; closed ${r.closedWords} words / ${r.height}px; all open ${r.allWords} words / ${r.openHeight}px`);
  for (const o of r.out) report.push(`  - layout: ${o}`);
  report.push(`  reading score ${r.score}/10 at ${width}px`);
  for (const [p, why] of r.pen) report.push(`  - minus ${p}: ${why}`);
  scores.push(r.score - (r.out.length ? 2 : 0));
  await page.close();
}
await browser.close();
console.log(report.join('\n'));
const final = Math.min(...scores);
console.log(`screenshots in ${outdir}`);
console.log(`automatic score ${final}/10. It points at what to look at; now read the screenshots.`);
process.exit(final >= 8 ? 0 : 1);
