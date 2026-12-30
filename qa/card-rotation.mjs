import assert from "node:assert/strict";
import { base, launch } from "./browser.mjs";

const stays = [
  "amani-lamai-luxury-camp", "eserian-ngorongoro", "amani-farmhouse",
  "amani-safari-lodge", "lobo-luxury-lodge", "lobo-camp",
];
const routes = [
  ["/", ".panels"],
  ...stays.map((slug) => ["/properties/" + slug, ".excursions"]),
  ["/activities", ".route-cards"], ["/safaris", ".route-cards"],
];

for (const engine of ["chromium", "webkit"]) {
  const browser = await launch(engine);
  try {
    const mobile = engine === "webkit";
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      isMobile: mobile, hasTouch: mobile, reducedMotion: "no-preference",
    });
    for (const [path, selector] of routes) {
      await page.goto(base + path);
      assert.equal(await page.getByRole("button", {name: /^(pause|resume) rotation$/i}).count(), 0);
      const group = page.locator(selector);
      const cards = group.locator("button[aria-pressed]");
      const selected = () => cards.evaluateAll((nodes) =>
        nodes.findIndex((node) => node.getAttribute("aria-pressed") === "true"));
      await group.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "center" }));
      await page.waitForTimeout(220);
      const start = await selected();
      assert.ok(start >= 0);
      if (!mobile) {
        await cards.nth(start).hover();
        await page.waitForFunction((selector) => {
          const photos = document.querySelectorAll(selector + " > :hover > :is(.photo, .collection-photo)");
          return photos.length > 0 && [...photos].every((photo) => {
            const transform = getComputedStyle(photo).transform;
            return transform !== "none" && Math.abs(new DOMMatrix(transform).a - 1.045) < 0.001;
          });
        }, selector, {timeout: 2500});
      }
      if (path === "/") {
        // Use real elapsed time for the reported stationary-pointer regression.
        await page.waitForFunction((selector) =>
          document.querySelector(selector).getAttribute("aria-pressed") === "false",
          selector + " button:nth-child(" + (start + 1) + ")", {timeout: 10500});
      } else {
        await page.clock.fastForward(8100);
      }
      assert.equal(await selected(), (start + 1) % await cards.count(), path);
      if (path === "/") await page.clock.install();
      const last = cards.last();
      if (mobile) await last.tap();
      else await last.click();
      await page.clock.fastForward(7000);
      assert.equal(await selected(), (await cards.count()) - 1, path + " manual selection");
      await page.clock.fastForward(1100);
      assert.equal(await selected(), 0, path + " wraparound after selection");
      console.log(engine, path);
    }
    const current = page.locator(".trip-card[data-open=true] button");
    await page.emulateMedia({ reducedMotion: "reduce" });
    const held = await current.getAttribute("aria-label");
    await page.waitForTimeout(100);
    await page.clock.fastForward(8100);
    assert.equal(await current.getAttribute("aria-label"), held);
  } finally {
    await browser.close();
  }
}
