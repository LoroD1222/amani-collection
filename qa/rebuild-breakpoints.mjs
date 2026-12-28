import { chromium, webkit } from "playwright";
import fs from "node:fs/promises";
const results = [],
  sam = new Map(),
  base = process.env.BASE_URL || "http://127.0.0.1:3124";
const pages = JSON.parse(
  await fs.readFile("qa/audit.rebuild.config.json"),
).cases.slice(0, 11);
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const b = await driver.launch();
  for (const [width, height, scale] of [
    [320, 640, 1],
    [699, 843, 1],
    [700, 843, 1],
    [701, 843, 1],
    [760, 1024, 1],
    [761, 1024, 1],
    [768, 1024, 1],
    [1024, 768, 1],
    [844, 390, 1],
    [720, 450, 2],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      deviceScaleFactor: scale,
      reducedMotion: "reduce",
    });
    p.on("response", (r) => {
      if (r.request().resourceType() === "image")
        sam.set(r.url(), {
          bytes: Number(r.headers()["content-length"]),
          status: r.status(),
        });
    });
    for (const c of pages) {
      await p.goto(base + c.route, { waitUntil: "domcontentloaded" });
      await p.evaluate(() => document.fonts.ready);
      const overflow = await p.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      results.push({
        engine,
        width,
        height,
        deviceScaleFactor: scale,
        route: c.route,
        overflow,
      });
    }
    await p.close();
  }
  await b.close();
}
await fs.writeFile(
  (process.env.QA_DIR || "reports/rebuild") + "/breakpoints.json",
  JSON.stringify({ results, samples: Object.fromEntries(sam) }, null, 2),
);
console.log(results.filter((v) => v.overflow > 0));
