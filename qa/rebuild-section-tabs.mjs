import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { base, launch } from "./browser.mjs";

const output = "reports/rebuild/stay-section-navigation";
await mkdir(output, { recursive: true });
const stays = JSON.parse(
  await readFile("components/rebuild/stays.json", "utf8"),
);
const rows = [];
for (const engine of ["chromium", "webkit"]) {
  const browser = await launch(engine);
  try {
    for (const width of [390, 768, 1049, 1440]) {
      const motion = width === 1049 ? "no-preference" : "reduce";
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        reducedMotion: motion,
      });
      for (const stay of Object.keys(stays)) {
        const url = base + "/properties/" + stay;
        const start = stay === "eserian-ngorongoro" ? "#rooms" : "#overview";
        await page.goto(url + start);
        const nav = page.locator(".section-tabs");
        const links = await nav
          .locator("a")
          .evaluateAll((els) => els.map((el) => el.hash));
        const active = nav.locator('[aria-current="location"]');
        async function expectSection(hash) {
          await page.waitForFunction(
            (hash) =>
              document.querySelector(".section-tabs [aria-current]")?.hash ===
              hash,
            hash,
          );
          assert.equal(await active.count(), 1);
        }
        await expectSection(start);
        for (const hash of [...links, ...links.toReversed()]) {
          await page.locator(hash).evaluate((section) => {
            window.scrollBy({
              top: section.getBoundingClientRect().top - 48,
              behavior: "instant",
            });
          });
          await expectSection(hash);
        }
        const last = nav.locator("a").last();
        await last.focus();
        await page.keyboard.press("Enter");
        await expectSection(links.at(-1));
        await page.waitForFunction(() => {
          const r = document
            .querySelector(".section-tabs [aria-current]")
            .getBoundingClientRect();
          return (
            r.left >= 0 && r.right <= document.documentElement.clientWidth + 1
          );
        });
        const duration = await nav.evaluate(
          (el) => getComputedStyle(el, "::before").transitionDuration,
        );
        assert.equal(duration !== "0s", motion === "no-preference");
        if (stay === "eserian-ngorongoro") {
          await nav.getByRole("link", { name: "Rooms", exact: true }).click();
          await expectSection("#rooms");
          await page.waitForFunction(() => {
            const rooms = document.getElementById("rooms");
            const inset = parseFloat(getComputedStyle(rooms).scrollMarginTop);
            return Math.abs(rooms.getBoundingClientRect().top - inset) < 2;
          });
          await nav.evaluate(async (el) => {
            await Promise.all(
              el
                .getAnimations({ subtree: true })
                .map((effect) => effect.finished),
            );
          });
          await nav.screenshot({
            path: output + "/" + engine + "-" + width + "-nav.png",
          });
        }
        if (stay === "amani-lamai-luxury-camp") {
          const open = page.getByRole("button", {
            name: "See all photos",
            exact: true,
          });
          const label = open.locator(".gallery-open-label");
          const size = await label.boundingBox();
          assert.equal(size.height, 54);
          const inset = await label.evaluate((el) => {
            const label = el.getBoundingClientRect(),
              tile = el.parentElement.getBoundingClientRect();
            return [tile.bottom - label.bottom, tile.right - label.right];
          });
          for (const side of inset)
            assert.ok(Math.abs(side - (width <= 700 ? 12 : 24)) < 1);
          await page.locator(".overview-photos").screenshot({
            path: output + "/" + engine + "-" + width + "-photos.jpg",
          });
          await open.focus();
          await page.keyboard.press("Enter");
          await page.locator('[data-audit-overlay="photo-gallery"]').waitFor();
          await page.keyboard.press("Escape");
          assert.ok(await open.evaluate((el) => el === document.activeElement));
          const slider = page.locator(".food-slider");
          for (const name of [
            "Grilled chicken",
            "Avocado and pepper salad",
            "Drinks under the acacia",
          ]) {
            await page.waitForFunction(
              (name) =>
                document.querySelector(".dish-caption h4").textContent === name,
              name,
            );
            if (width > 700) {
              const [title, place, arrows, copy, button, progress] =
                await Promise.all(
                  [
                    ".dish-caption h4",
                    ".dish-caption small",
                    ".gallery-control",
                    ".dish-copy",
                    ".dish-copy .cta",
                    ".dish-progress",
                  ].map((selector) => slider.locator(selector).boundingBox()),
                );
              assert.ok(
                title.y + title.height <= place.y + 1 &&
                  title.x + title.width <= arrows.x,
              );
              assert.ok(arrows.y + arrows.height <= copy.y + copy.height);
              assert.ok(
                button.y + button.height <= progress.y &&
                  progress.y + progress.height <= title.y + 1,
              );
            }
            if (name === "Avocado and pepper salad") {
              await page.waitForFunction(() => {
                const rail = document.querySelector(".dish-rail");
                const [first, next] = rail.children;
                return (
                  Math.abs(
                    rail.scrollLeft - (next.offsetLeft - first.offsetLeft),
                  ) < 2
                );
              });
              await slider.screenshot({
                path: output + "/" + engine + "-" + width + "-dishes.jpg",
              });
            }
            await slider.getByRole("button", { name: "Next dish" }).click();
          }
        }
        rows.push({ engine, width, motion, stay, sections: links.length });
      }
      await page.close();
      console.log(engine, width, "passed");
    }
  } finally {
    await browser.close();
  }
}
await writeFile(output + "/results.json", JSON.stringify(rows, null, 2));
