import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { validateReport } from "../validate.js";
import { loadSample } from "./load-sample.js";

/** Validates every `*.json` sample in a folder against its capture, including that every screenshot image exists. */
const dir = resolve(process.argv[2] ?? ".");
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
if (files.length === 0) {
  console.error(`No sample files in ${dir}`);
  process.exit(1);
}

let failed = 0;
for (const file of files) {
  const { capture, report, missingImages } = loadSample(join(dir, file));
  const result = validateReport(report, capture);
  if (result.ok && missingImages.length === 0) {
    console.log(`PASS ${file} (${result.report.status}, ${result.report.findings.length} findings)`);
  } else {
    failed++;
    console.log(`FAIL ${file}`);
    if (!result.ok) for (const i of result.issues) console.log(`  ${i.path}: ${i.message}`);
    for (const id of missingImages) console.log(`  screenshot '${id}' has no image file`);
  }
}
process.exit(failed ? 1 : 0);
