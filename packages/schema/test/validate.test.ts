import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validateReport } from "../src/index.js";
import { loadSample } from "../src/cli/load-sample.js";

const samplesDir = join(import.meta.dirname, "../../../fixtures/samples");
const load = (file: string) => {
  const { capture, report } = loadSample(join(samplesDir, file));
  return structuredClone({ capture, report });
};
const messages = (r: ReturnType<typeof validateReport>) => (r.ok ? [] : r.issues.map((i) => i.message).join("\n"));

describe("Phase 0 sample reports", () => {
  const files = readdirSync(samplesDir).filter((f) => f.endsWith(".json"));

  it("includes the typical, incomplete and strong samples", () => {
    expect(files.sort()).toEqual(["01-typical.json", "02-incomplete.json", "03-strong.json"]);
  });

  it.each(files)("%s validates against the schema and its capture", (file) => {
    const { capture, report } = load(file);
    const result = validateReport(report, capture);
    expect(messages(result)).toEqual([]);
  });

  it.each(files)("%s has an image file for every screenshot", (file) => {
    expect(loadSample(join(samplesDir, file)).missingImages).toEqual([]);
  });
});

describe("validateReport rejects unsupported reports", () => {
  const fresh = () => load("01-typical.json");

  it("rejects a reference to a screenshot that was never captured", () => {
    const s = fresh();
    s.report.findings[2].evidence[1].screenshotId = "shot_mobile_9";
    expect(messages(validateReport(s.report, s.capture))).toContain("not in the capture");
  });

  it("rejects a quote that does not appear in the cited text", () => {
    const s = fresh();
    s.report.findings[0].evidence[0].quote = "I am a senior engineer";
    expect(messages(validateReport(s.report, s.capture))).toContain("quote does not appear");
  });

  it("rejects a region outside the screenshot", () => {
    const s = fresh();
    s.report.findings[2].evidence[1].box.y = 700;
    expect(messages(validateReport(s.report, s.capture))).toContain("outside screenshot");
  });

  it("rejects 'complete' when the capture recorded limits", () => {
    const s = fresh();
    s.capture.limits.push({ viewport: "mobile", reason: "consent_banner" });
    expect(messages(validateReport(s.report, s.capture))).toContain("'complete' but coverage is missing");
  });

  it("rejects a partial report that does not say what is missing", () => {
    const s = load("02-incomplete.json");
    s.report.coverage.notAssessed = [];
    expect(messages(validateReport(s.report, s.capture))).toContain("must say what was not assessed");
  });

  it("rejects more than three high-priority findings", () => {
    const s = fresh();
    const extra = s.report.findings.map((f: { id: string }, i: number) => ({ ...f, id: `x${i}`, priority: "high" }));
    s.report.findings.push(...extra);
    expect(messages(validateReport(s.report, s.capture))).toContain("high-priority findings");
  });

  it("rejects a finding in a rubric group that was not assessed", () => {
    const s = load("02-incomplete.json");
    s.report.findings[0].rubricId = "mobile_a11y.overflow";
    expect(messages(validateReport(s.report, s.capture))).toContain("not listed as assessed");
  });

  it("requires matchesTarget exactly when a target role is given", () => {
    const s = fresh();
    delete s.report.firstImpression.matchesTarget;
    expect(messages(validateReport(s.report, s.capture))).toContain("required when targetRole is given");
  });

  it("rejects a schema version it does not know", () => {
    const s = fresh();
    s.report.schemaVersion = "9.9.9";
    expect(validateReport(s.report, s.capture).ok).toBe(false);
  });

  it("rejects a complete review when only desktop was captured", () => {
    const s = fresh();
    s.capture.screenshots = s.capture.screenshots.filter((x: { viewport: string }) => x.viewport === "desktop");
    s.report.findings[2].evidence = [s.report.findings[2].evidence[0]];
    const msg = messages(validateReport(s.report, s.capture));
    expect(msg).toContain("no screenshots were captured for: mobile");
    expect(msg).toContain("declares [desktop, mobile]");
  });

  it("rejects a complete review that skipped a rubric group", () => {
    const s = load("03-strong.json");
    s.report.coverage.assessed = ["positioning", "work", "hierarchy"];
    s.report.findings = [];
    s.report.strengths = s.report.strengths.slice(0, 2);
    expect(messages(validateReport(s.report, s.capture))).toContain("these groups were not assessed: mobile_a11y");
  });

  it("rejects a number that disagrees with the cited measurement", () => {
    const s = fresh();
    s.report.findings[2].observation = "The page is 120 px wider than the screen.";
    expect(messages(validateReport(s.report, s.capture))).toContain("the number 120 is not backed");
  });

  it("rejects evidence from a viewport the finding is not about", () => {
    const s = fresh();
    s.report.findings[2].evidence.push({ kind: "text", textBlockId: "text_desktop_2", quote: "I build things" });
    expect(messages(validateReport(s.report, s.capture))).toContain("cites desktop evidence");
  });

  it("rejects the viewport width passed off as the overflow amount", () => {
    const s = fresh();
    s.report.findings[2].observation = "The page is 390 px wider than the screen.";
    expect(messages(validateReport(s.report, s.capture))).toContain("the number 390 is not backed");
  });

  it("rejects a measured claim that disagrees with its measurement", () => {
    const s = fresh();
    s.report.findings[2].measuredClaims[0].value = 390;
    s.report.findings[2].observation = "The page is 390 px wider than the screen.";
    expect(messages(validateReport(s.report, s.capture))).toContain("claims 390 but 'meas_mobile_overflow' measured 598");
  });

  it("rejects a claim on a measurement the finding does not cite", () => {
    const s = fresh();
    s.report.findings[2].measuredClaims.push({ measurementId: "meas_desktop_overflow", value: 0, unit: "px" });
    expect(messages(validateReport(s.report, s.capture))).toContain("claimed but not cited");
  });

  it("rejects a complete review when the capture itself only requested desktop", () => {
    const s = load("03-strong.json");
    s.capture.viewports = s.capture.viewports.filter((v: { name: string }) => v.name === "desktop");
    s.capture.screenshots = s.capture.screenshots.filter((x: { viewport: string }) => x.viewport === "desktop");
    s.capture.measurements = s.capture.measurements.filter((m: { viewport: string }) => m.viewport === "desktop");
    s.capture.textBlocks = s.capture.textBlocks.filter((b: { viewport: string }) => b.viewport === "desktop");
    s.report.provenance.captureScope.viewports = ["desktop"];
    s.report.findings[0].viewports = ["desktop"];
    s.report.findings[0].evidence = s.report.findings[0].evidence.filter((e: { measurementId?: string }) => e.measurementId !== "meas_mobile_unnamed_buttons");
    s.report.findings[0].measuredClaims = [s.report.findings[0].measuredClaims[0]];
    s.report.strengths = s.report.strengths.slice(0, 2);
    expect(messages(validateReport(s.report, s.capture))).toEqual("'complete' but no screenshots were captured for: mobile");
  });
});
