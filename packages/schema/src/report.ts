import { z } from "zod";
import { ViewportName } from "./capture.js";

export const REPORT_SCHEMA_VERSION = "0.1.0";

/** Rubric IDs are stable across rubric versions so rescans can match findings. */
export const RubricGroup = z.enum(["positioning", "work", "hierarchy", "mobile_a11y"]);
export type RubricGroup = z.infer<typeof RubricGroup>;

export const RubricId = z.string().regex(/^(positioning|work|hierarchy|mobile_a11y)\.[a-z_]+$/);

export const Box = z.object({
  x: z.number().nonnegative(),
  y: z.number().nonnegative(),
  width: z.number().positive(),
  height: z.number().positive(),
});

/** A pointer into the capture. Validation rejects references that do not resolve. */
export const EvidenceRef = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("region"), screenshotId: z.string(), box: Box, note: z.string().optional() }),
  z.object({ kind: z.literal("text"), textBlockId: z.string(), quote: z.string().min(1) }),
  z.object({ kind: z.literal("measurement"), measurementId: z.string() }),
]);
export type EvidenceRef = z.infer<typeof EvidenceRef>;

/**
 * A number the finding states, tied to the measurement it comes from. Every
 * number in a finding's title or observation must be one of these values (or
 * appear in a cited quote), and each claim must equal its measurement.
 */
export const MeasuredClaim = z.object({
  measurementId: z.string(),
  value: z.union([z.number(), z.boolean(), z.string()]),
  unit: z.string().optional(),
});
export type MeasuredClaim = z.infer<typeof MeasuredClaim>;

export const Finding = z.object({
  id: z.string().min(1),
  rubricId: RubricId,
  priority: z.enum(["high", "medium", "low"]),
  viewports: z.array(ViewportName).min(1),
  title: z.string().min(1).max(120),
  /** What the reviewer saw, in plain language. */
  observation: z.string().min(1),
  whyItMatters: z.string().min(1),
  recommendation: z.string().min(1),
  /** How the owner can confirm the change worked, ideally visible on rescan. */
  howToConfirm: z.string().min(1),
  evidence: z.array(EvidenceRef).min(1),
  measuredClaims: z.array(MeasuredClaim).default([]),
});
export type Finding = z.infer<typeof Finding>;

export const Strength = z.object({
  rubricId: RubricId,
  summary: z.string().min(1),
  evidence: z.array(EvidenceRef).min(1),
});

export const FirstImpression = z.object({
  /** Optional role the owner entered at submission. */
  targetRole: z.string().min(1).optional(),
  /** The role the homepage appears to communicate, judged independently. */
  perceivedRole: z.string().min(1),
  /** The project a visitor notices first, or null when none is visible. */
  firstNoticedProject: z.string().min(1).nullable(),
  /** Set only when targetRole is given. */
  matchesTarget: z.enum(["yes", "partly", "no"]).optional(),
  explanation: z.string().min(1),
  evidence: z.array(EvidenceRef).min(1),
});

export const NotAssessed = z.object({
  area: z.union([RubricGroup, z.literal("first_impression")]),
  reason: z.string().min(1),
});

export const Provenance = z.object({
  provider: z.string().min(1),
  model: z.string().min(1),
  promptVersion: z.string().min(1),
  rubricVersion: z.string().min(1),
  captureScope: z.object({
    pages: z.literal(1),
    viewports: z.array(ViewportName).min(1),
  }),
});

export const Report = z.object({
  schemaVersion: z.literal(REPORT_SCHEMA_VERSION),
  reportId: z.string().min(1),
  captureId: z.string().min(1),
  createdAt: z.string().datetime(),
  /** complete: every rubric group assessed. partial: some coverage missing. failed: no usable review. */
  status: z.enum(["complete", "partial", "failed"]),
  provenance: Provenance,
  firstImpression: FirstImpression.nullable(),
  findings: z.array(Finding),
  strengths: z.array(Strength),
  coverage: z.object({
    assessed: z.array(RubricGroup),
    notAssessed: z.array(NotAssessed),
  }),
});
export type Report = z.infer<typeof Report>;
