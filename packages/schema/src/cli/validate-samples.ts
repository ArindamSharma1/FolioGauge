import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { validateReport } from "../validate.js";

/** Validates every `*.json` sample in a folder. Each file holds `{ capture, report }`. */
const dir = resolve(process.argv[2] ?? ".");
const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
if (files.length === 0) {
  console.error(`No sample files in ${dir}`);
  process.exit(1);
}

let failed = 0;
for (const file of files) {
  const { capture, report } = JSON.parse(readFileSync(join(dir, file), "utf8"));
  const result = validateReport(report, capture);
  if (result.ok) {
    console.log(`PASS ${file} (${result.report.status}, ${result.report.findings.length} findings)`);
  } else {
    failed++;
    console.log(`FAIL ${file}`);
    for (const i of result.issues) console.log(`  ${i.path}: ${i.message}`);
  }
}
process.exit(failed ? 1 : 0);
