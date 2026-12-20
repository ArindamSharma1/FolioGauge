import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium, type Page } from "playwright";
import { Capture, type CoverageLimit, type Measurement, type Screenshot, type TextBlock, type ViewportName } from "@foliogauge/schema";

/**
 * Captures the synthetic fixture sites in fixtures/sites into fixtures/captures.
 * Sites are served from disk under http://fixture.local/<site>/; every other
 * request is aborted, so the browser never touches the network.
 *
 * This is a fixture tool, not the Phase 1 capture worker: it has no URL
 * validation or job handling because it only ever loads local files.
 */

const ROOT = resolve(import.meta.dirname, "../../..");
const SITES = join(ROOT, "fixtures/sites");
const OUT = join(ROOT, "fixtures/captures");
const ORIGIN = "http://fixture.local";
const READINESS_MS = 5_000;
const MAX_SCREENS = 3;
const VIEWPORTS: { name: ViewportName; width: number; height: number }[] = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

interface ViewportResult {
  screenshots: Screenshot[];
  textBlocks: TextBlock[];
  measurements: Measurement[];
  limits: CoverageLimit[];
}

async function waitUntilReady(page: Page): Promise<boolean> {
  try {
    // Bounded readiness: a visible heading plus some real text, then fonts.
    await page.waitForFunction(
      () => {
        const h = document.querySelector("h1, h2");
        return !!h && (h as HTMLElement).offsetParent !== null && document.body.innerText.trim().length >= 40;
      },
      undefined,
      { timeout: READINESS_MS },
    );
    await page.evaluate(() => document.fonts.ready);
    return true;
  } catch {
    return false;
  }
}

async function captureViewport(page: Page, site: string, vp: (typeof VIEWPORTS)[number], outDir: string): Promise<ViewportResult> {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.goto(`${ORIGIN}/${site}/`, { waitUntil: "domcontentloaded" });
  if (!(await waitUntilReady(page))) {
    return {
      screenshots: [],
      textBlocks: [],
      measurements: [],
      limits: [{ viewport: vp.name, reason: "readiness_timeout", detail: `Main content was not visible within ${READINESS_MS / 1000} s.` }],
    };
  }
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}" });

  const facts = await page.evaluate(() => {
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && r.right > 0 && r.left < innerWidth + 1;
    };
    const selectorOf = (el: Element): string => {
      const parts: string[] = [];
      let cur: Element | null = el;
      while (cur && cur !== document.body && parts.length < 3) {
        if (cur.id) { parts.unshift(`#${cur.id}`); break; }
        const cls = [...cur.classList][0];
        const same = cur.parentElement ? [...cur.parentElement.children].filter((c) => c.tagName === cur!.tagName) : [];
        const nth = same.length > 1 ? `:nth-of-type(${same.indexOf(cur) + 1})` : "";
        parts.unshift(`${cur.tagName.toLowerCase()}${cls ? `.${cls}` : ""}${nth}`);
        cur = cur.parentElement;
      }
      return parts.join(" > ");
    };
    const roleOf = (tag: string) =>
      /^H[1-6]$/.test(tag) ? "heading" : tag === "P" ? "paragraph" : tag === "A" ? "link" : tag === "BUTTON" ? "button" : tag === "NAV" ? "nav" : "other";

    const blocks: { text: string; role: string; selector: string }[] = [];
    for (const el of document.querySelectorAll("nav, h1, h2, h3, p, a, button")) {
      if (!visible(el)) continue;
      if (el.tagName !== "NAV" && el.closest("nav")) continue;
      if ((el.tagName === "A" || el.tagName === "BUTTON") && el.closest("p, h1, h2, h3")) continue;
      const text = (el as HTMLElement).innerText.replace(/\s+/g, " ").trim();
      if (text) blocks.push({ text, role: roleOf(el.tagName), selector: selectorOf(el) });
    }

    const overflow = Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const projects =
      document.querySelector("#projects, #work, .projects, .work") ??
      [...document.querySelectorAll("h2, h3")].find((h) => /project|work/i.test((h as HTMLElement).innerText));
    const projectTop = projects ? Math.round(projects.getBoundingClientRect().top + scrollY) : null;
    const unnamed = [...document.querySelectorAll("button, [role=button]")].filter(
      (b) => visible(b) && !(b as HTMLElement).innerText.trim() && !b.getAttribute("aria-label") && !b.getAttribute("aria-labelledby") && !b.getAttribute("title"),
    );
    const consent = [...document.querySelectorAll("body *")].some((el) => {
      const cs = getComputedStyle(el);
      if (cs.position !== "fixed" && cs.position !== "sticky") return false;
      const r = el.getBoundingClientRect();
      return r.width * r.height > innerWidth * innerHeight * 0.25 && /cookie|consent/i.test((el as HTMLElement).innerText);
    });
    return {
      blocks,
      overflow,
      projectTop,
      projectSelector: projects ? selectorOf(projects) : null,
      unnamedCount: unnamed.length,
      unnamedSelector: unnamed[0] ? selectorOf(unnamed[0]) : null,
      consent,
      pageHeight: document.documentElement.scrollHeight,
    };
  });

  const screenshots: Screenshot[] = [];
  for (let i = 0, y = 0; i < MAX_SCREENS && y < facts.pageHeight; i++, y += vp.height) {
    const height = Math.min(vp.height, facts.pageHeight - y);
    const id = `shot_${vp.name}_${i + 1}`;
    await page.screenshot({ path: join(outDir, `${id}.png`), fullPage: true, clip: { x: 0, y, width: vp.width, height } });
    screenshots.push({ id, viewport: vp.name, width: vp.width, height, pageOffsetY: y, file: `${id}.png` });
  }

  const textBlocks: TextBlock[] = facts.blocks.map((b, i) => ({
    id: `text_${vp.name}_${i + 1}`,
    viewport: vp.name,
    text: b.text,
    role: b.role as TextBlock["role"],
    selector: b.selector,
  }));

  const measurements: Measurement[] = [
    { id: `meas_${vp.name}_overflow`, viewport: vp.name, kind: "horizontal_overflow_px", value: facts.overflow, unit: "px" },
    {
      id: `meas_${vp.name}_unnamed_buttons`,
      viewport: vp.name,
      kind: "buttons_without_accessible_name",
      value: facts.unnamedCount,
      ...(facts.unnamedSelector ? { selector: facts.unnamedSelector } : {}),
    },
  ];
  if (facts.projectTop !== null && facts.projectSelector) {
    measurements.push({
      id: `meas_${vp.name}_first_project_top`,
      viewport: vp.name,
      kind: "first_project_top_px",
      value: facts.projectTop,
      unit: "px",
      selector: facts.projectSelector,
    });
  }

  const limits: CoverageLimit[] = facts.consent
    ? [{ viewport: vp.name, reason: "consent_banner", detail: "A cookie or consent overlay covers a large part of the screen." }]
    : [];
  return { screenshots, textBlocks, measurements, limits };
}

async function main() {
  const only = process.argv[2];
  const sites = readdirSync(SITES, { withFileTypes: true })
    .filter((d) => d.isDirectory() && (!only || d.name === only))
    .map((d) => d.name)
    .sort();
  const browser = await chromium.launch();
  try {
    for (const site of sites) {
      const context = await browser.newContext({ reducedMotion: "reduce", deviceScaleFactor: 1 });
      await context.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== ORIGIN) return route.abort("blockedbyclient");
        const [, name, ...rest] = url.pathname.split("/");
        const file = join(SITES, name ?? "", rest.join("/") || "index.html");
        if (!resolve(file).startsWith(SITES)) return route.abort("accessdenied");
        try {
          return route.fulfill({ body: readFileSync(file), ...(file.endsWith(".html") ? { contentType: "text/html" } : {}) });
        } catch {
          return route.fulfill({ status: 404, body: "not found" });
        }
      });
      // tsx compiles named functions with an esbuild `__name` helper; define it in the page so evaluate() works.
      await context.addInitScript("globalThis.__name = (fn) => fn;");
      const page = await context.newPage();
      const outDir = join(OUT, site);
      rmSync(outDir, { recursive: true, force: true });
      mkdirSync(outDir, { recursive: true });

      const results: ViewportResult[] = [];
      for (const vp of VIEWPORTS) results.push(await captureViewport(page, site, vp, outDir));
      await context.close();

      const capture = Capture.parse({
        captureId: `cap_${site}`,
        submittedUrl: `${ORIGIN}/${site}/`,
        finalUrl: `${ORIGIN}/${site}/`,
        capturedAt: new Date().toISOString(),
        browser: { name: "chromium", version: browser.version() },
        viewports: VIEWPORTS,
        screenshots: results.flatMap((r) => r.screenshots),
        textBlocks: results.flatMap((r) => r.textBlocks),
        measurements: results.flatMap((r) => r.measurements),
        limits: results.flatMap((r) => r.limits),
      });
      writeFileSync(join(outDir, "capture.json"), JSON.stringify(capture, null, 2) + "\n");
      const lim = capture.limits.map((l) => `${l.viewport}:${l.reason}`).join(", ") || "none";
      console.log(`${site}: ${capture.screenshots.length} screenshots, ${capture.textBlocks.length} text blocks, limits ${lim}`);
    }
  } finally {
    await browser.close();
  }
}

await main();
