import { chromium, webkit } from "playwright";
import fs from "node:fs/promises";
const findings = [];
const base = process.env.BASE_URL || "http://127.0.0.1:3124";
const inventory = JSON.parse(await fs.readFile("qa/audit.rebuild.config.json"));
for (const [engine, driver] of Object.entries({ chromium, webkit })) {
  const browser = await driver.launch();
  try {
    for (const width of [390, 768, 1440]) {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        reducedMotion: "reduce",
      });
      await page.route("**/*", (route) => route.continue());
      const pending = [];
      const errors = [];
      const samples = new Map();
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.request().resourceType() !== "image") return;
        const path = new URL(r.url()).pathname;
        pending.push(
          r
            .body()
            .then((body) => {
              samples.set(path, { status: r.status(), bytes: body.length });
            })
            .catch((error) => errors.push(path + " " + error.message)),
        );
      });
      for (const spec of inventory.cases.slice(0, 11)) {
        const response = await page.goto(base + spec.route);
        await page.locator("img").evaluateAll((imgs) =>
          Promise.all(
            imgs.map((i) => {
              i.loading = "eager";
              return i.decode().catch(() => {});
            }),
          ),
        );
        await Promise.all(pending.splice(0));
        const info = await page.evaluate(() => ({
          title: document.title,
          h1: document.querySelector("h1")?.innerText,
          overflow: document.documentElement.scrollWidth - innerWidth,
          broken: [...document.images]
            .filter((i) => i.getClientRects().length && !i.naturalWidth)
            .map((i) => i.currentSrc),
          canonical: document.querySelector("link[rel=canonical]")?.href,
        }));
        findings.push({
          engine,
          width,
          route: spec.route,
          status: response.status(),
          ...info,
          errors: errors.splice(0),
        });
      }
      findings.push({ engine, width, samples: Object.fromEntries(samples) });
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
await fs.writeFile(
  (process.env.QA_DIR || "reports/rebuild") + "/browser-health.json",
  JSON.stringify(findings, null, 2),
);
console.log(
  findings
    .filter(
      (f) =>
        f.status !== undefined &&
        (f.status !== 200 || f.broken.length || f.overflow || f.errors.length),
    )
    .map((f) => [f.engine, f.width, f.route, f.overflow, f.broken, f.errors]),
);
if (
  findings.some((f) =>
    f.samples
      ? Object.values(f.samples).some(
          (r) => r.status !== 200 || r.bytes <= 0 || r.bytes >= 250000,
        )
      : f.status !== 200 || f.errors.length || f.broken.length || f.overflow,
  )
)
  process.exitCode = 1;
