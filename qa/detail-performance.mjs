import { base, launch } from "./browser.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
const b = await launch();
const folder = process.env.QA_DIR || "reports/pages/verified";
mkdirSync(folder, { recursive: true });
const report = {
  base,
  commit: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
  environment:
    "390 × 844, DPR 2, CPU 4×, 100 ms latency, 500 kB/s, local production build with an empty cache",
  rows: [],
};
try {
  const config = JSON.parse(readFileSync("qa/audit.config.json"));
  for (const c of config.cases.filter(
    (c) => c.detail && c.capturePage !== false,
  )) {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const cdp = await p.context().newCDPSession(p);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 100,
      downloadThroughput: 500000,
      uploadThroughput: 125000,
      connectionType: "cellular4g",
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await p.addInitScript(() => {
      window.stats = { cls: 0 };
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          if (!e.hadRecentInput) window.stats.cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((list) => {
        let e = list.getEntries().at(-1);
        window.stats.lcp = e.startTime;
        window.stats.element = e.element?.tagName;
        window.stats.photo = e.element?.getAttribute("data-photo");
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await p.goto(base + c.route, { waitUntil: "load", timeout: 60000 });
    await p.waitForTimeout(2600);
    const metrics = await p.evaluate(() => ({
      ...window.stats,
      fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
      bytes: performance
        .getEntriesByType("resource")
        .reduce((n, r) => n + r.transferSize, 0),
    }));
    report.rows.push({ route: c.route, ...metrics });
    console.log(c.id, metrics.lcp, metrics.cls);
    writeFileSync(
      folder + "/performance.json",
      JSON.stringify(report, null, 2),
    );
    await p.close();
  }
} finally {
  await b.close();
}
