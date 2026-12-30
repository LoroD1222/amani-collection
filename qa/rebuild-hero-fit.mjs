import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { base, launch } from "./browser.mjs";
import stays from "../components/rebuild/stays.json" with { type: "json" };

const output = "reports/responsive-fit/hero";
await mkdir(output, { recursive: true });
const receipts = [];
const failures = [];
for (const engine of ["chromium", "webkit"]) {
  const browser = await launch(engine);
  try {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [463, 1074],
      [768, 1024],
      [844, 390],
      [1024, 768],
      [1440, 800],
      [1728, 990],
      [1792, 1008],
      [2048, 1168],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        reducedMotion: "reduce",
      });
      await page.goto(base);
      const icon = page.locator('link[rel="icon"]').first();
      assert.equal(
        (
          await page.request.get(
            new URL(await icon.getAttribute("href"), base).href,
          )
        ).status(),
        200,
      );
      async function check(route, slide) {
        await page.evaluate(() => document.fonts.ready);
        const metrics = await page.evaluate(() => {
          const rect = (selector) =>
            document.querySelector(selector)?.getBoundingClientRect();
          const headline = rect(".scene.current .headline, .stay-hero h1");
          const controls = rect(".hero-bottom, .stay-booking-row");
          const header = rect("header");
          const bar = rect(".bottom-bar");
          const limit = bar?.height
            ? Math.min(innerHeight, bar.top)
            : innerHeight;
          const slidePhoto = document.querySelector(".scene.current .land");
          const photoBox = slidePhoto?.getBoundingClientRect();
          return {
            fullPhonePhoto: !slidePhoto || innerWidth > 700 || (
              getComputedStyle(slidePhoto).objectFit === "contain" &&
              photoBox.left >= -1 && photoBox.right <= innerWidth + 1 &&
              photoBox.top >= headline.bottom - 1 &&
              photoBox.bottom <= controls.top + 1
            ),
            headGap: headline.top - header.bottom,
            copyGap: controls.top - headline.bottom,
            bottomGap: limit - controls.bottom,
            thumbGap: limit - (rect(".hero .picker")?.bottom ?? 0),
          };
        });
        function expectFit(ok, message) {
          if (!ok) failures.push(message);
        }
        const id = [engine, width, route, slide].join(" ");
        expectFit(metrics.fullPhonePhoto, id + " full photo framing");
        expectFit(
          metrics.headGap >= -2,
          id + " header/title " + metrics.headGap,
        );
        expectFit(
          metrics.copyGap >= -1,
          id + " headline/copy " + metrics.copyGap,
        );
        // In a very short landscape window, a stay masthead can scroll slightly.
        if (height >= 568 || route === "/")
          expectFit(
            metrics.bottomGap >= -1,
            id + " action " + metrics.bottomGap,
          );
        if (route === "/" && width <= 700)
          expectFit(metrics.thumbGap >= -1, id + " picker " + metrics.thumbGap);
        receipts.push({ engine, width, height, route, slide, ...metrics });
      }
      for (let i = 0; i < 4; i++) {
        await page
          .locator(".picker button")
          .nth(i)
          .evaluate((el) => el.click());
        await check("/", i);
      }
      for (const slug of Object.keys(stays)) {
        const route = "/properties/" + slug;
        await page.goto(base + route);
        await check(route);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
await writeFile(output + "/results.json", JSON.stringify(receipts, null, 2));
assert.deepEqual(failures, []);
console.log(receipts.length, "hero fit checks passed");
