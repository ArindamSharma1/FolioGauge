import { chromium } from "playwright";

/** Confirms the pinned Chromium launches and renders. Touches no network. */
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.setContent("<h1>FolioGauge capture smoke test</h1>");
console.log(`chromium ${browser.version()}: ${await page.textContent("h1")}`);
await browser.close();
