import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/**
 * Loads a sample file `{ captureFile, report }` and the capture it points to.
 * Node-only; not exported from the package entry so browsers never import it.
 */
export function loadSample(samplePath: string): { capture: any; report: any; missingImages: string[] } {
  const sample = JSON.parse(readFileSync(samplePath, "utf8"));
  const capturePath = resolve(dirname(samplePath), sample.captureFile);
  const capture = JSON.parse(readFileSync(capturePath, "utf8"));
  const missingImages = (capture.screenshots ?? [])
    .filter((s: { file?: string }) => !s.file || !existsSync(join(dirname(capturePath), s.file)))
    .map((s: { id: string }) => s.id);
  return { capture, report: sample.report, missingImages };
}
