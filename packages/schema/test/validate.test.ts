import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validateReport } from "../src/index.js";

const samplesDir = join(import.meta.dirname, "../../../fixtures/samples");
const load = (file: string) => JSON.parse(readFileSync(join(samplesDir, file), "utf8"));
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
});
