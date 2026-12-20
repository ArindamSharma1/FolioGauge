import { z } from "zod";

/**
 * Evidence produced by the capture worker. The browser assigns every ID; the
 * model may only cite IDs that appear here.
 */

export const ViewportName = z.enum(["desktop", "mobile"]);
export type ViewportName = z.infer<typeof ViewportName>;

const EvidenceId = z.string().regex(/^[a-z]+_[a-z0-9_-]+$/, "evidence IDs look like 'shot_desktop_1'");

export const Screenshot = z.object({
  id: EvidenceId,
  viewport: ViewportName,
  /** Pixel size of the stored image. Regions must fall inside it. */
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  /** Vertical offset of this image within the full page, in CSS pixels. */
  pageOffsetY: z.number().int().nonnegative().default(0),
  /** Image file name, relative to the capture's folder. */
  file: z.string().regex(/^[\w.-]+\.png$/).optional(),
});
export type Screenshot = z.infer<typeof Screenshot>;

export const TextBlock = z.object({
  id: EvidenceId,
  viewport: ViewportName,
  /** Rendered, visible text as extracted by the browser. */
  text: z.string().min(1),
  role: z.enum(["heading", "paragraph", "link", "button", "nav", "other"]),
  selector: z.string().optional(),
});
export type TextBlock = z.infer<typeof TextBlock>;

export const Measurement = z.object({
  id: EvidenceId,
  viewport: ViewportName,
  /** What the browser measured, e.g. "horizontal_overflow_px". */
  kind: z.string().min(1),
  value: z.union([z.number(), z.boolean(), z.string()]),
  unit: z.string().optional(),
  selector: z.string().optional(),
});
export type Measurement = z.infer<typeof Measurement>;

export const CoverageLimit = z.object({
  viewport: ViewportName.optional(),
  reason: z.enum([
    "readiness_timeout",
    "consent_banner",
    "login_wall",
    "bot_challenge",
    "robots_disallowed",
    "navigation_failed",
    "content_truncated",
    "external_resources_blocked",
  ]),
  detail: z.string().optional(),
});
export type CoverageLimit = z.infer<typeof CoverageLimit>;

export const Capture = z.object({
  captureId: z.string().min(1),
  /** URL as submitted, kept for display. */
  submittedUrl: z.string().url(),
  /** Normalized URL actually loaded after redirects. */
  finalUrl: z.string().url(),
  capturedAt: z.string().datetime(),
  browser: z.object({ name: z.string(), version: z.string() }),
  viewports: z
    .array(z.object({ name: ViewportName, width: z.number().int(), height: z.number().int() }))
    .min(1),
  screenshots: z.array(Screenshot),
  textBlocks: z.array(TextBlock),
  measurements: z.array(Measurement),
  limits: z.array(CoverageLimit),
});
export type Capture = z.infer<typeof Capture>;
