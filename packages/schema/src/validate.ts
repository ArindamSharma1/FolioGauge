import { Capture } from "./capture.js";
import { EvidenceRef, type Finding, Report, RubricGroup } from "./report.js";
import type { ViewportName } from "./capture.js";

export const MAX_HIGH_PRIORITY = 3;

export interface ValidationIssue {
  path: string;
  message: string;
}

export type ValidationResult =
  | { ok: true; report: Report; capture: Capture }
  | { ok: false; issues: ValidationIssue[] };

/** Collapse whitespace and unify quotes so a faithful quote is not rejected over formatting. */
function normalize(text: string): string {
  return text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();
}

/** The viewport of the capture item a reference points at, or undefined if it does not resolve. */
function refViewport(ref: EvidenceRef, capture: Capture): ViewportName | undefined {
  switch (ref.kind) {
    case "region":
      return capture.screenshots.find((s) => s.id === ref.screenshotId)?.viewport;
    case "text":
      return capture.textBlocks.find((b) => b.id === ref.textBlockId)?.viewport;
    case "measurement":
      return capture.measurements.find((m) => m.id === ref.measurementId)?.viewport;
  }
}

const NUMBER = /\d[\d,]*(?:\.\d+)?/g;
const toNumber = (raw: string) => Number(raw.replace(/,/g, ""));

/** Both viewports must be captured before a review can be called complete. */
export const REQUIRED_VIEWPORTS: readonly ViewportName[] = ["desktop", "mobile"];

/**
 * Each measured claim must cite a measurement the finding lists as evidence and
 * match its value and unit. Every number in the finding's title or observation
 * must be a claimed value or appear in a cited quote, so a number cannot be
 * borrowed from an unrelated fact such as the viewport size.
 */
function checkClaims(f: Finding, capture: Capture, path: string, issues: ValidationIssue[]): void {
  const allowed = new Set<number>();
  f.measuredClaims.forEach((claim, ci) => {
    const cpath = `${path}.measuredClaims.${ci}`;
    const m = capture.measurements.find((x) => x.id === claim.measurementId);
    if (!m) {
      issues.push({ path: cpath, message: `measurement '${claim.measurementId}' is not in the capture` });
      return;
    }
    if (!f.evidence.some((r) => r.kind === "measurement" && r.measurementId === m.id)) {
      issues.push({ path: cpath, message: `measurement '${m.id}' is claimed but not cited as evidence` });
    }
    if (claim.value !== m.value) {
      issues.push({ path: cpath, message: `claims ${String(claim.value)} but '${m.id}' measured ${String(m.value)}` });
    }
    if ((claim.unit ?? null) !== (m.unit ?? null)) {
      issues.push({ path: cpath, message: `claims unit '${claim.unit ?? ""}' but '${m.id}' is in '${m.unit ?? ""}'` });
    }
    if (typeof claim.value === "number") allowed.add(claim.value);
  });
  for (const ref of f.evidence) {
    if (ref.kind === "text") for (const n of ref.quote.match(NUMBER) ?? []) allowed.add(toNumber(n));
  }
  for (const raw of `${f.title} ${f.observation}`.match(NUMBER) ?? []) {
    if (!allowed.has(toNumber(raw))) {
      issues.push({ path: `${path}.observation`, message: `the number ${raw} is not backed by a measured claim or a cited quote` });
    }
  }
}

function checkRef(ref: EvidenceRef, capture: Capture, path: string, issues: ValidationIssue[]): void {
  switch (ref.kind) {
    case "region": {
      const shot = capture.screenshots.find((s) => s.id === ref.screenshotId);
      if (!shot) {
        issues.push({ path, message: `screenshot '${ref.screenshotId}' is not in the capture` });
        return;
      }
      const { x, y, width, height } = ref.box;
      if (x + width > shot.width || y + height > shot.height) {
        issues.push({ path, message: `region falls outside screenshot '${shot.id}' (${shot.width}x${shot.height})` });
      }
      return;
    }
    case "text": {
      const block = capture.textBlocks.find((b) => b.id === ref.textBlockId);
      if (!block) {
        issues.push({ path, message: `text block '${ref.textBlockId}' is not in the capture` });
        return;
      }
      if (!normalize(block.text).includes(normalize(ref.quote))) {
        issues.push({ path, message: `quote does not appear in text block '${block.id}'` });
      }
      return;
    }
    case "measurement": {
      if (!capture.measurements.some((m) => m.id === ref.measurementId)) {
        issues.push({ path, message: `measurement '${ref.measurementId}' is not in the capture` });
      }
      return;
    }
  }
}

/**
 * Validates a model report against its capture: schema shape first, then that
 * every evidence reference resolves, quotes match captured text, and the
 * report's status agrees with its coverage. A valid reference does not prove a
 * qualitative claim; that is judged by human review.
 */
export function validateReport(rawReport: unknown, rawCapture: unknown): ValidationResult {
  const issues: ValidationIssue[] = [];
  const capture = Capture.safeParse(rawCapture);
  const report = Report.safeParse(rawReport);
  for (const [name, parsed] of [["capture", capture], ["report", report]] as const) {
    if (!parsed.success) {
      for (const i of parsed.error.issues) issues.push({ path: `${name}.${i.path.join(".")}`, message: i.message });
    }
  }
  if (!capture.success || !report.success) return { ok: false, issues };

  const c = capture.data;
  const r = report.data;

  if (r.captureId !== c.captureId) {
    issues.push({ path: "report.captureId", message: `does not match capture '${c.captureId}'` });
  }

  // The capture scope is derived from what was actually captured, not from what the report says.
  const captured = new Set(c.screenshots.map((s) => s.viewport));
  const declared = new Set(r.provenance.captureScope.viewports);
  const sameScope = captured.size === declared.size && [...captured].every((v) => declared.has(v));
  if (!sameScope) {
    issues.push({
      path: "report.provenance.captureScope.viewports",
      message: `declares [${[...declared].join(", ")}] but the capture has screenshots for [${[...captured].join(", ")}]`,
    });
  }

  const findingIds = new Set<string>();
  r.findings.forEach((f, fi) => {
    const path = `report.findings.${fi}`;
    if (findingIds.has(f.id)) issues.push({ path: `${path}.id`, message: `duplicate finding id '${f.id}'` });
    findingIds.add(f.id);
    for (const v of f.viewports) {
      if (!captured.has(v)) issues.push({ path: `${path}.viewports`, message: `claims the ${v} view, which was not captured` });
    }
    f.evidence.forEach((ref, ei) => {
      checkRef(ref, c, `${path}.evidence.${ei}`, issues);
      const v = refViewport(ref, c);
      if (v && !f.viewports.includes(v)) {
        issues.push({ path: `${path}.evidence.${ei}`, message: `cites ${v} evidence but the finding is about [${f.viewports.join(", ")}]` });
      }
    });
    checkClaims(f, c, path, issues);
  });
  r.strengths.forEach((s, si) =>
    s.evidence.forEach((ref, ei) => checkRef(ref, c, `report.strengths.${si}.evidence.${ei}`, issues)),
  );
  if (r.firstImpression) {
    const fi = r.firstImpression;
    fi.evidence.forEach((ref, ei) => checkRef(ref, c, `report.firstImpression.evidence.${ei}`, issues));
    if (fi.targetRole === undefined && fi.matchesTarget !== undefined) {
      issues.push({ path: "report.firstImpression.matchesTarget", message: "set without a targetRole" });
    }
    if (fi.targetRole !== undefined && fi.matchesTarget === undefined) {
      issues.push({ path: "report.firstImpression.matchesTarget", message: "required when targetRole is given" });
    }
  }

  const high = r.findings.filter((f) => f.priority === "high").length;
  if (high > MAX_HIGH_PRIORITY) {
    issues.push({ path: "report.findings", message: `${high} high-priority findings; the report leads with at most ${MAX_HIGH_PRIORITY}` });
  }

  const missing = r.coverage.notAssessed.length > 0 || r.firstImpression === null;
  if (r.status === "complete" && (missing || c.limits.length > 0)) {
    issues.push({ path: "report.status", message: "'complete' but coverage is missing or the capture recorded limits" });
  }
  if (r.status === "complete") {
    const unassessed = RubricGroup.options.filter((g) => !r.coverage.assessed.includes(g));
    if (unassessed.length) {
      issues.push({ path: "report.coverage.assessed", message: `'complete' but these groups were not assessed: ${unassessed.join(", ")}` });
    }
    const uncaptured = REQUIRED_VIEWPORTS.filter((v) => !captured.has(v));
    if (uncaptured.length) {
      issues.push({ path: "report.status", message: `'complete' but no screenshots were captured for: ${uncaptured.join(", ")}` });
    }
  }
  if (r.status === "partial" && r.coverage.notAssessed.length === 0) {
    issues.push({ path: "report.coverage.notAssessed", message: "a partial report must say what was not assessed" });
  }
  if (r.status === "failed" && (r.findings.length > 0 || r.strengths.length > 0)) {
    issues.push({ path: "report.status", message: "a failed report must not carry findings or strengths" });
  }
  const assessed = new Set(r.coverage.assessed);
  r.findings.forEach((f, fi) => {
    const group = f.rubricId.split(".")[0] as (typeof r.coverage.assessed)[number];
    if (!assessed.has(group)) {
      issues.push({ path: `report.findings.${fi}.rubricId`, message: `group '${group}' is not listed as assessed` });
    }
  });

  return issues.length ? { ok: false, issues } : { ok: true, report: r, capture: c };
}
