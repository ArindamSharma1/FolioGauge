// Render graphviz .dot files to page-ready SVG and refuse to write a broken one.
//
//   node <skills-dir>/writeup/render.mjs flow1.dot flow2.dot ...
//
// Writes flowN.svg next to each input: no <?xml?>/<!DOCTYPE>, natural width (the page CSS caps it at 100%),
// ready to paste into a .diagzoom. Needs only Node:
// the first run installs @viz-js/viz, graphviz compiled to WebAssembly, into
// ~/.cache/writeup-render. Nothing system-wide, no `dot` binary.
//
// Exits 1 and names the diagram and box when:
//   - graphviz reports any error or warning,
//   - a box renders with no text (an invalid HTML label renders as an empty box
//     instead of failing — this is how blank boxes reached a page once),
//   - a box is tagged "add" but every row in it says "kept".
// Empty table cells are filled with "–" before rendering, since an empty cell
// is the usual cause of an invalid label.

import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";

const VIZ_VERSION = "3.30.0";
const CACHE = join(homedir(), ".cache", "writeup-render");
const VIZ_ENTRY = join(CACHE, "node_modules", "@viz-js", "viz", "dist", "viz.js");

async function loadViz() {
  if (!existsSync(VIZ_ENTRY)) {
    mkdirSync(CACHE, { recursive: true });
    console.error(`installing @viz-js/viz@${VIZ_VERSION} into ${CACHE} (first run only)`);
    execSync(`npm install --silent --no-save --prefix "${CACHE}" @viz-js/viz@${VIZ_VERSION}`, {
      stdio: "inherit",
    });
  }
  const mod = await import(pathToFileURL(VIZ_ENTRY).href);
  return mod.instance();
}

function fillEmptyCells(dot) {
  return dot
    .replace(/(<FONT\b[^>]*>)(\s*)(<\/FONT>)/gi, "$1–$3")
    .replace(/(<TD\b[^>]*>)(\s*)(<\/TD>)/gi, "$1–$3")
    .replace(/(<B>)(\s*)(<\/B>)/gi, "$1–$3");
}

function nodeProblems(svg) {
  const problems = [];
  const nodeRe = /<g id="node\d+" class="node">\s*<title>([\s\S]*?)<\/title>([\s\S]*?)(?=<g id="(?:node|edge)\d+"|<\/g>\s*<\/svg>)/g;
  for (const [, title, body] of svg.matchAll(nodeRe)) {
    const texts = [...body.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)]
      .map((m) => m[1].replace(/<[^>]+>/g, "").trim())
      .filter(Boolean);
    if (texts.length === 0) {
      problems.push(`box "${title}" rendered empty (invalid label markup?)`);
      continue;
    }
    const header = texts[0];
    if (/·\s*add\b/.test(header)) {
      const rest = texts.slice(1);
      const values = rest.filter((_, i) => i % 2 === 1);
      if (values.length && values.every((v) => /^kept\b/i.test(v))) {
        problems.push(`box "${title}" is tagged add but every row says kept — tag it read, or mark the new rows`);
      }
    }
  }
  return problems;
}

function finish(svg) {
  return svg
    .replace(/<\?xml[^>]*\?>\s*/, "")
    .replace(/<!DOCTYPE[^>]*>\s*/, "")
    .replace(/<svg([^>]*?)\sheight="[^"]*"/, "<svg$1");
}

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("usage: node render.mjs <file.dot> [...]");
  process.exit(2);
}

const viz = await loadViz();
let failed = false;
for (const file of files) {
  const dot = fillEmptyCells(readFileSync(file, "utf8"));
  const result = viz.render(dot, { format: "svg" });
  // Font-width warnings for non-ASCII characters (·, –) only affect spacing.
  const problems = (result.errors || [])
    .filter((e) => !/no value for width of non-ASCII character/.test(e.message))
    .map((e) => `graphviz ${e.level}: ${e.message.trim()}`);
  if (result.status === "success") problems.push(...nodeProblems(result.output));
  if (problems.length) {
    failed = true;
    console.error(`${basename(file)}: NOT written`);
    for (const p of problems) console.error(`  - ${p}`);
    continue;
  }
  const out = file.replace(/\.dot$/, "") + ".svg";
  writeFileSync(out, finish(result.output));
  console.log(`${basename(file)} -> ${basename(out)}`);
}
process.exit(failed ? 1 : 0);
