import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { base, launch } from "./browser.mjs";

const inventory = JSON.parse(
  await readFile("qa/audit.rebuild.config.json", "utf8"),
);
const routes = new Set([
  ...inventory.cases.map(({ route }) => route),
  "/safaris",
]);

for (const [engine, width, height] of [
  ["chromium", 1440, 900],
  ["webkit", 390, 844],
]) {
  const browser = await launch(engine);
  try {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "no-preference",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    for (const route of routes) {
      const response = await page.goto(base + route);
      assert.equal(
        response.status(),
        route.includes("does-not-exist") ? 404 : 200,
        route,
      );
      await page.evaluate(() => document.fonts.ready);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      // Exercise a visible layer in main content, independently of the shared footer.
      const layer = page
        .locator("main :is(.drift-title,.drift-photo,.depth-photo):visible")
        .first();
      const center = await layer.evaluate((e) => {
        const section = e.closest(".depth-track, .drift-scene, section");
        const r = section.getBoundingClientRect();
        return scrollY + r.top + (r.height - innerHeight) / 2;
      });
      async function translation(top) {
        await page.evaluate(
          (y) => scrollTo({ top: y, behavior: "instant" }),
          top,
        );
        await page.waitForTimeout(100);
        return layer.evaluate((e) => getComputedStyle(e).translate);
      }
      const start = Math.max(0, center - 120);
      assert.notEqual(
        await translation(start),
        await translation(start + 320),
        route + " motion",
      );
      await page.emulateMedia({ reducedMotion: "reduce" });
      assert.equal(await translation(start), "none", route + " reduced motion");
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        route + " overflow",
      );
      console.log(engine, width, route);
    }
    await page.goto(base + "/safaris");
    const finder = page.getByRole("form", { name: "Find a safari" });
    const length = finder.locator('select[name="length"]');
    if (await length.isVisible()) {
      await length.selectOption("12 to 15 days");
    } else {
      await finder.locator("summary").first().click();
      await finder.getByRole("button", { name: /12 to 15 days/ }).click();
    }
    await finder.getByRole("button", { name: "Show the safaris" }).click();
    await page
      .getByRole("heading", { name: "Safaris from 12 to 15 days" })
      .waitFor();
    assert.equal(await page.locator("[data-route-option]").count(), 2);
    assert.equal(
      new URL(page.url()).searchParams.get("length"),
      "12 to 15 days",
    );

    await page.goto(base + "/contact#questions");
    const question = page.locator("#questions details").nth(1);
    await question.locator("summary").click();
    await question.locator("p").waitFor();
    await page.goto(base + "/privacy-policy");
    await page.locator('nav a[href="#credits"]').click();
    await page.waitForURL("**/privacy-policy#credits");
    assert.ok(await page.locator("#credits").isVisible());
    await page.goto(base + "/rebuild-page-does-not-exist");
    await page.getByRole("link", { name: "Back to the home page" }).click();
    await page.waitForURL(base + "/");

    // Simulate a retry locally. The same suite can smoke-test public routes read-only.
    if (["localhost", "127.0.0.1"].includes(new URL(base).hostname)) {
      for (const path of [
        "/contact",
        "/your-route?nights=8&regions=Arusha&adults=2&children=1&month=July",
      ]) {
        await page.goto(base + path);
        const form = page.locator("form.request");
        const payloads = [];
        await page.route("**/api/enquiry", async (request) => {
          payloads.push(request.request().postDataJSON());
          await request.fulfill({
            status: payloads.length === 1 ? 503 : 200,
            json: { message: "Synthetic response", fixture: true },
          });
        });
        await form.getByLabel("Your name").fill("Synthetic guest");
        await form
          .getByLabel("Email", { exact: true })
          .fill("qa@example.invalid");
        await form.locator("textarea").fill("Fixture note");
        await form.locator("button").click();
        await form.getByRole("alert").waitFor();
        await form.getByRole("button", { name: "Try again" }).click();
        await page.waitForURL("**/thank-you");
        assert.deepEqual(payloads[1], payloads[0]);
        if (path.startsWith("/your-route")) {
          assert.equal(payloads[1].nights, 8);
          assert.deepEqual(payloads[1].regions, ["Arusha"]);
        }
        await page.unroute("**/api/enquiry");
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
