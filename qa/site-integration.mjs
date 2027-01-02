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
    const sectionsByPage = new Map();
    const internalLinks = new Set();
    for (const route of routes) {
      const response = await page.goto(base + route);
      assert.equal(
        response.status(),
        route.includes("does-not-exist") ? 404 : 200,
        route,
      );
      const inventory = await page.evaluate(() => ({
        ids: Array.from(document.querySelectorAll("[id]"), node => node.id),
        links: Array.from(document.querySelectorAll("a[href]"), a => a.href)
          .filter(href => new URL(href).origin === location.origin),
      }));
      sectionsByPage.set(route, new Set(inventory.ids));
      for (const href of inventory.links) internalLinks.add(href);
      await page.evaluate(() => document.fonts.ready);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      assert.equal(await page.locator(".photo-sweep").count(), 0, route + " photo reveal overlay");
      // Verify artwork motion even on pages whose first photographic section is the footer.
      const layer = page
        .locator(".cover .drift-art:visible, main :is(.drift-art,.drift-photo,.depth-photo):visible, footer .drift-art:visible")
        .first();
      const center = await layer.evaluate((e) => {
        const section = e.closest(".depth-track, .drift-scene, section");
        const r = section.getBoundingClientRect();
        return scrollY + r.top + (r.height - innerHeight) / 2;
      });
      async function translation(top, target = layer, previous) {
        await page.evaluate(async (y) => {
          scrollTo({ top: y, behavior: "instant" });
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
        }, top);
        await page.waitForTimeout(100);
        if (previous !== undefined) {
          await page.waitForFunction(
            ({ node, before }) => getComputedStyle(node).translate !== before,
            { node: await target.elementHandle(), before: previous },
            { timeout: 2500 },
          );
        }
        return target.evaluate((e) => getComputedStyle(e).translate);
      }
      const start = Math.max(0, center - 120);
      const initialTranslation = await translation(start);
      assert.notEqual(
        initialTranslation,
        await translation(start + 320, layer, initialTranslation),
        route + " motion",
      );
      async function photoTravel(target, top, distance) {
        const position = () => target.evaluate((e) => e.getBoundingClientRect().top + scrollY);
        const before = await translation(top, target);
        const startPosition = await position();
        await translation(top + distance, target, before);
        return (await position()) - startPosition;
      }
      const heroArtwork = page.locator(
        "main :is(.stay-hero, .safari-scene, .cover)[data-drift-exit] .drift-art:visible",
      ).first();
      if (await heroArtwork.count()) {
        const travel = await photoTravel(heroArtwork, 0, 140);
        if (route === "/properties/amani-lamai-luxury-camp") {
          assert.ok(travel <= -26 && travel >= -70, `Lamai tent moved ${travel.toFixed(1)} px`);
          const headline = page.locator(".stay-hero h1");
          const titleTravel = await photoTravel(headline, 0, 140);
          assert.ok(titleTravel >= 20 && titleTravel <= 45, `Lamai heading moved ${titleTravel.toFixed(1)} px`);
          const cutout = page.locator(".stay-hero .art-cut");
          assert.equal(await translation(140, cutout), await translation(140, heroArtwork), "Lamai cutout stays aligned with the tent");
        } else {
          assert.ok(travel >= 70, `${route} moved ${travel.toFixed(1)} px on the first 140 px of scroll`);
        }
      }
      if (route === "/" && width >= 701) {
        const faqPhoto = page.locator("#questions .faq-image img");
        const handoff = await page.locator("#plan-your-trip").evaluate((el) =>
          scrollY + el.getBoundingClientRect().top - innerHeight * 0.56);
        await translation(handoff, faqPhoto);
        const hidden = await faqPhoto.evaluate((photo) => {
          const faq = photo.closest("section");
          const edge = Math.min(faq.getBoundingClientRect().bottom, faq.nextElementSibling.getBoundingClientRect().top);
          return photo.getBoundingClientRect().bottom - edge;
        });
        assert.ok(hidden <= 1, `Planner covered ${hidden.toFixed(1)} px of the FAQ photo`);

        const diningTitle = page.locator("#dining .feature h2");
        const entrance = await diningTitle.evaluate((el) =>
          scrollY + el.closest(".feature").getBoundingClientRect().top - innerHeight * 0.56);
        assert.equal(await translation(entrance, diningTitle), "none", "Dining title stays readable at the handoff");
      }
      if (route === "/activities") {
        const cardPhoto = page.locator(".activity-grid .drift-photo:visible").first();
        assert.ok(await photoTravel(cardPhoto, 0, 140) >= 12, "Activity card visibly moves on first scroll");
      }
      if (route === "/restaurants") {
        const photo = page.locator(".reservation-field");
        const approach = await photo.evaluate((e) => {
          const stage = e.closest("[data-drift-exit]").getBoundingClientRect();
          return scrollY + stage.top - innerHeight + 100;
        });
        assert.ok(await photoTravel(photo, approach, 140) >= 9, "Dining photo moves while entering the viewport");
      }
      if (route === "/our-story") {
        const founders = page.locator(".story-founders");
        const foundersTop = await founders.evaluate((el) =>
          scrollY + el.getBoundingClientRect().top);
        const photo = founders.locator(".drift-art");
        assert.ok(
          await photoTravel(photo, foundersTop, 250) > 12,
          "Founders photo moves through its own section",
        );
        const scene = page.locator(".year-scene");
        const [top, distance] = await scene.evaluate((e) => {
          const box = e.getBoundingClientRect();
          return [scrollY + box.top, box.height * 0.4];
        });
        const background = scene.locator(".drift-art").first();
        const initial = await translation(top, background);
        const scrolled = await translation(top + distance, background, initial);
        assert.notEqual(scrolled, initial, "Story timeline photo motion");
        assert.equal(
          await scene.locator(".year-foreground").evaluate((e) => getComputedStyle(e).translate),
          scrolled,
          "Story timeline layers stay aligned",
        );
      }
      if (route === "/properties/amani-safari-lodge") {
        const photo = heroArtwork.locator("img");
        assert.match(await photo.getAttribute("alt"), /veranda and swimming pool/);
        await photo.evaluate((image) => image.decode());
        assert.match(
          await photo.evaluate((image) => image.currentSrc),
          /545988d01328ff92acc0a031d93a7c4b1146f4f9-/,
        );
      }
      if (route === "/properties/lobo-camp" && width >= 701) {
        const lines = await page.locator("#lions-for-neighbours .scene-feature h2")
          .evaluate((title) => {
            const lineHeight = parseFloat(getComputedStyle(title).lineHeight);
            return Math.round(title.getBoundingClientRect().height / lineHeight);
          });
        assert.equal(lines, 1, "Lobo wildlife title fits on one desktop line");
      }
      if (engine === "webkit" && route.startsWith("/properties/")) {
        await translation(0);
        assert.equal(await page.locator(".bottom-bar").isVisible(), false, route + " duplicate hero booking bar");
        assert.ok(await page.locator(".stay-booking-row .cta").first().isVisible());
        const tabs = page.locator(".section-tabs a");
        assert.ok(
          await tabs.evaluateAll((links) =>
            links.every((link) => link.getBoundingClientRect().height >= 44)),
          route + " mobile section tab touch height",
        );
        const offsets = await tabs.evaluateAll((links) => links.map((link) =>
          document.getElementById(link.hash.slice(1)).getBoundingClientRect().top));
        assert.deepEqual(offsets, offsets.toSorted((a, b) => a - b), route + " tab and section order");

        const map = page.locator("#transfer-map");
        const height = await map.evaluate((el) => el.clientHeight);
        const choices = page.locator('.direction-tabs button[aria-controls="transfer-map"]');
        for (const [index, choice] of (await choices.all()).entries()) {
          await choice.click();
          await page.waitForFunction(
            (index) =>
              document.querySelector("#transfer-map")?.getAttribute("data-option") === String(index),
            index,
          );
          assert.equal(await choice.getAttribute("aria-pressed"), "true", route + " selected transfer");
          assert.equal(await map.getAttribute("data-option"), String(index));
          assert.equal(await map.evaluate((el) => el.clientHeight), height, route + " transfer map height");
        }
      }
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
    for (const href of internalLinks) {
      const { pathname, hash } = new URL(href);
      if (pathname === "/media-licenses.txt") {
        assert.equal((await page.request.get(href)).status(), 200);
        continue;
      }
      assert.ok(sectionsByPage.has(pathname), "Unknown destination: " + href);
      if (hash) assert.ok(sectionsByPage.get(pathname).has(decodeURIComponent(hash.slice(1))), "Missing section: " + href);
    }

    for (const [label, path, heading] of [
      ["Activities", "/activities", "Your days"],
      ["Dining", "/restaurants", "Eat well"],
      ["Our story", "/our-story", "Peace"],
    ]) {
      await page.goto(base);
      const menu = engine === "webkit" ? page.getByRole("navigation", { name: "Mobile", exact: true }) :
        page.getByRole("navigation", { name: "Main", exact: true });
      if (engine === "webkit") await page.locator(".menu-toggle").click();
      await menu.getByRole("link", { name: label, exact: true }).click();
      await page.waitForURL(base + path);
      assert.ok((await page.locator("h1").innerText()).includes(heading));
    }
    await page.goto(base);
    const safari = page.locator(".safari-grid a").nth(2);
    const name = await safari.locator("h3").innerText();
    await safari.click();
    assert.equal(new URL(page.url()).pathname, "/safaris");
    assert.equal(await page.locator('.trip-card[data-open="true"] h3').textContent(), name);

    await page.goto(base + "/properties/amani-farmhouse");
    if (engine === "webkit") await page.locator(".menu-toggle").click();
    const planner = page.locator(engine === "webkit" ? "#site-menu nav" : "header").getByRole("link", { name: "Plan your trip", exact: true }).first();
    await planner.click();
    assert.equal(new URL(page.url()).searchParams.get("stay"), "Amani Farmhouse");
    assert.equal(await page.locator("#nights-2 output").textContent(), "1");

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
