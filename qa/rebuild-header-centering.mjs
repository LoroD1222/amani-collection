import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { base, launch } from "./browser.mjs";

const out = process.env.QA_DIR || "reports/rebuild/header-centering";
await mkdir(out, { recursive: true });

const stay = "/properties/amani-lamai-luxury-camp";
const routes = [
  stay,
  "/",
  "/activities",
  "/restaurants",
  "/our-story",
  "/plan-your-trip",
  "/privacy-policy",
];
const widths = [
  2048, 1440, 1176, 1049, 1034, 1000, 961, 960, 768, 701, 700, 390, 320,
];
const results = [];

for (const engine of ["chromium", "webkit"]) {
  const browser = await launch(engine);
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    for (const route of routes) {
      await page.goto(base + route);
      const logo = page.locator("header > .brand img");
      await logo.waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        const measurement = await logo.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const centerOffset =
            box.left + box.width / 2 - document.documentElement.clientWidth / 2;
          const controls = el
            .closest("header")
            .querySelectorAll(
              ":scope > nav, :scope > .menu-toggle, :scope > .cta",
            );
          const gaps = Array.from(controls, (control) =>
            control.getBoundingClientRect(),
          )
            .filter((r) => r.width > 0)
            .map((r) => Math.max(box.left - r.right, r.left - box.right));
          return { centerOffset, logoLeft: box.left, gap: Math.min(...gaps) };
        });
        const location = engine + " " + route + " at " + width + "px";
        if (width > 700) {
          assert.ok(
            Math.abs(measurement.centerOffset) <= 1,
            location + " center offset " + measurement.centerOffset,
          );
        } else {
          assert.ok(
            measurement.logoLeft >= 0 && measurement.logoLeft <= width / 4,
            location + " left logo offset " + measurement.logoLeft,
          );
        }
        assert.ok(measurement.gap >= 16, location + " gap " + measurement.gap);
        results.push({ engine, route, width, ...measurement });
        if (route === stay && [390, 1034].includes(width)) {
          await page
            .locator("header")
            .screenshot({ path: out + "/" + engine + "-" + width + ".png" });
        }
      }
    }
  } finally {
    await browser.close();
  }
}
await writeFile(out + "/results.json", JSON.stringify(results, null, 2));
console.log(results.length, "center and clearance checks passed");
