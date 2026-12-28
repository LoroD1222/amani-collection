import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { chromium } from "playwright";
import { base } from "./browser.mjs";

const out = process.env.QA_DIR || "reports/rebuild/zoom";
const temp = await mkdtemp(join(tmpdir(), "amani-zoom-"));
const extension = join(temp, "extension");
await mkdir(extension);
await mkdir(out, { recursive: true });
await writeFile(
  join(extension, "manifest.json"),
  JSON.stringify({
    manifest_version: 3,
    name: "Local Amani zoom check",
    version: "1.0",
    permissions: ["tabs"],
    background: { service_worker: "worker.js" },
  }),
);
await writeFile(
  join(extension, "worker.js"),
  "chrome.runtime.onInstalled.addListener(() => {});",
);
const ctx = await chromium.launchPersistentContext(join(temp, "profile"), {
  channel: "chromium",
  headless: true,
  viewport: null,
  args: [
    "--window-size=1440,900",
    "--load-extension=" + extension,
    "--disable-extensions-except=" + extension,
  ],
});
try {
  const worker =
    ctx.serviceWorkers()[0] ||
    (await ctx.waitForEvent("serviceworker", { timeout: 10000 }));
  const page = ctx.pages()[0];
  const results = [];
  const routes = JSON.parse(
    await readFile("qa/audit.rebuild.config.json"),
  ).cases.slice(0, 11);
  for (const route of routes) {
    await page.goto(base + route.route);
    const factor = await worker.evaluate(async (url) => {
      const [tab] = await chrome.tabs.query({ url });
      await chrome.tabs.setZoom(tab.id, 2);
      return chrome.tabs.getZoom(tab.id);
    }, base + "/*");
    assert.equal(factor, 2);
    await page.evaluate(() => document.fonts.ready);
    const metrics = await page.evaluate(() => ({
      width: innerWidth,
      height: innerHeight,
      dpr: devicePixelRatio,
      overflow:
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    }));
    await page.screenshot({ path: out + "/" + route.id + ".png" });
    results.push({ route: route.route, factor, ...metrics });
    await writeFile(out + "/report.json", JSON.stringify(results, null, 2));
  }
  console.log(
    results.length,
    "routes measured at 200% zoom",
    results.filter((r) => r.overflow),
  );
} finally {
  await ctx.close();
}
