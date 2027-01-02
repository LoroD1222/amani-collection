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
      [360, 800],
      [375, 667],
      [390, 844],
      [430, 932],
      [667, 375],
      [768, 1024],
      [844, 390],
      [1024, 768],
      [1440, 800],
      [1440, 1097],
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
      async function checkRoof() {
        const roof = await page.locator(".scene.current .front").evaluateAll(([front]) => {
          if (!front) return null;
          const style = getComputedStyle(front);
          const photo = getComputedStyle(front.querySelector(".land"));
          const [maskX, maskY] = style.maskPosition.split(" ");
          const scale = parseFloat(photo.width) / 1440;
          const width = parseFloat(style.maskSize);
          const x = maskX.endsWith("%")
            ? (front.clientWidth - width) * parseFloat(maskX) / 100
            : parseFloat(maskX);
          return {
            visible: front.clientHeight > 0 && style.maskImage !== "none",
            x: (x - parseFloat(photo.left)) / scale,
            y: (parseFloat(maskY) - parseFloat(photo.top)) / scale,
            width: width / scale,
          };
        });
        return roof;
      }
      async function check(route, slide) {
        await page.evaluate(() => document.fonts.ready);
        const metrics = await page.evaluate(() => {
          const rect = (selector) =>
            document.querySelector(selector)?.getBoundingClientRect();
          const headline = rect(".scene.current .headline, .stay-hero h1");
          const controls = rect(".hero-bottom, .stay-booking-row");
          const header = rect("header");
          const bar = document.querySelector(".bottom-bar");
          const bounds = bar?.getBoundingClientRect();
          const limit = bounds?.height && getComputedStyle(bar).visibility === "visible"
            ? Math.min(innerHeight, bounds.top)
            : innerHeight;
          return {
            headGap: headline.top - header.bottom,
            copyGap: controls.top - headline.bottom,
            bottomGap: limit - controls.bottom,
            heroHeight: rect("#home")?.height,
            pickerGap: (rect(".hero .picker")?.top ?? 0) - controls.bottom,
          };
        });
        function expectFit(ok, message) {
          if (!ok) failures.push(message);
        }
        const id = [engine, width, route, slide].join(" ");
        expectFit(
          metrics.headGap >= -2,
          id + " header/title " + metrics.headGap,
        );
        expectFit(
          metrics.copyGap >= -1,
          id + " headline/copy " + metrics.copyGap,
        );
        if (route === "/") {
          expectFit(metrics.heroHeight > height, id + " hero height " + metrics.heroHeight);
          expectFit(metrics.pickerGap >= 0, id + " picker overlaps controls");
        }
        if (width <= 700 || height <= 448 || route !== "/") {
          expectFit(
            metrics.bottomGap >= -1,
            id + " action " + metrics.bottomGap,
          );
        }
        receipts.push({ engine, width, height, route, slide, ...metrics });
      }
      for (let i = 0; i < 6; i++) {
        await page
          .locator(".picker button")
          .nth(i)
          .evaluate((el) => el.click());
        await page.waitForFunction(
          (index) =>
            document.querySelectorAll(".picker button")[index]
              ?.getAttribute("aria-pressed") === "true",
          i,
        );
        const photoFade = await page.locator(".scene.current > picture > .land")
          .evaluate((photo) => getComputedStyle(photo).maskImage);
        if (i === 5) {
          // Lobo Camp uses the full photo and a separate gradient over it.
          assert.equal(photoFade, "none");
        } else {
          assert.match(photoFade, /linear-gradient/, `${engine} ${width} slide ${i} photo fades at its lower edge`);
        }
        // Cutout bounds measured in the original 1440-wide photos.
        const expected = [[0, 656, 1440], null, [380, 145, 842], [445, 268, 500]][i];
        const roof = await checkRoof();
        if (expected) {
          assert.ok(roof?.visible, engine + " missing roof at " + width);
          for (const [j, key] of ["x", "y", "width"].entries()) {
            assert.ok(Math.abs(roof[key] - expected[j]) < 1,
              [engine, width, i, key, roof[key], expected[j]].join(" "));
          }
        }
        if (i === 0 && (width === 390 || (width === 1440 && height === 1097))) {
          const frame = await page.locator(".scene.current").evaluate((scene) => {
            const photo = scene.querySelector(".land").getBoundingClientRect();
            const title = scene.querySelector("h1");
            return [photo.left, photo.top, title.offsetTop, parseFloat(getComputedStyle(title).fontSize)];
          });
          // Approved Lamai hero instances 120:1788 (phone) and 29:751 (desktop).
          const design = width === 390 ? [-79, -168, 95.59, 55.325] : [0, -630, 230, 131];
          frame.forEach((value, j) => assert.ok(Math.abs(value - design[j]) < 1,
            engine + " " + width + " Lamai frame " + frame + " expected " + design));
        }
        await check("/", i);
      }
      if (width === 390 || (width === 1440 && height === 800)) {
        await page.locator(".picker button").first().evaluate((el) => el.click());
        const scene = page.locator(".scene.current.lamai");
        await scene.waitFor();
        const chairs = await scene.locator("picture > .land").first().evaluate((image) => {
          const box = image.getBoundingClientRect();
          return box.top + box.width * 1530 / 1440;
        });
        assert.ok(chairs < height, `${engine} ${width} Lamai chairs extend below the opening viewport`);
        await page.emulateMedia({ reducedMotion: "no-preference" });
        const scroll = async (y) => {
          await page.evaluate((top) => scrollTo({top, behavior: "instant"}), y);
          await page.waitForTimeout(100);
        };
        await scroll(140);
        const motion = await scene.evaluate((el) => ({
          art: getComputedStyle(el.querySelector("picture > .land")).translate,
          cutout: getComputedStyle(el.querySelector(".front")).translate,
          title: getComputedStyle(el.querySelector(".headline")).translate,
          titleReveal: getComputedStyle(el.querySelector(".hero-title-reveal")).animationName,
        }));
        assert.equal(motion.art, motion.cutout, "Roof cutout follows the source photo");
        assert.equal(motion.title, "none", "Photo moves independently of the title");
        assert.equal(motion.titleReveal, "hero-lettering-arrival");
        const photoTravel = parseFloat(motion.art.split(" ")[1]);
        assert.ok(photoTravel >= (width < 701 ? 48 : 40),
          `${engine} ${width} home hero parallax moved ${photoTravel.toFixed(1)} px`);

        const dining = page.locator("#dining .feature");
        const approach = await dining.evaluate((el) => {
          const box = el.getBoundingClientRect();
          return scrollY + box.top - innerHeight + (innerHeight + box.height) * .3;
        });
        const pictureOffset = () => dining.evaluate((el) =>
          el.querySelector(".garden-back").getBoundingClientRect().top - el.getBoundingClientRect().top,
        );
        await scroll(approach);
        const start = await pictureOffset();
        await scroll(approach + 160);
        assert.ok(await pictureOffset() - start >= 9, `${engine} ${width} dining parallax`);
        assert.equal(
          await dining.locator(".garden-back").evaluate((el) => getComputedStyle(el).translate),
          await dining.locator(".garden-flowers").evaluate((el) => getComputedStyle(el).translate),
          "Dining flower cutout follows the main photo",
        );
        await page.emulateMedia({ reducedMotion: "reduce" });
        assert.equal(await scene.locator("picture > .land").first().evaluate((el) => getComputedStyle(el).translate), "none");
        await scroll(0);
      }
      const picker = page.getByRole("group", { name: "Featured stays" });
      await picker.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
      const eserian = picker.locator("button").nth(1);
      await eserian.click();
      await page.waitForFunction(() => document.querySelector(".scene.current")?.classList.contains("eserian"));
      assert.equal(await eserian.getAttribute("aria-pressed"), "true");
      await page.getByRole("link", { name: "See the stays", exact: true }).first().click();
      await page.waitForURL("**/#stays");
      for (const slug of Object.keys(stays)) {
        const route = "/properties/" + slug;
        await page.goto(base + route);
        await check(route);
        const registered = await page.locator(".stay-hero").evaluate((hero) => {
          const background = hero.querySelector(".art-bg");
          const foreground = hero.querySelector(".art-cut");
          if (!foreground?.querySelector("img")?.getClientRects().length) return null;
          const whole = background.getBoundingClientRect();
          const cut = foreground.getBoundingClientRect();
          return { x: cut.left - whole.left, y: (cut.top - whole.top) * 1440 / whole.width };
        });
        if (registered) {
          const offset = {
            "amani-lamai-luxury-camp": 656,
            "amani-farmhouse": 656,
            "lobo-luxury-lodge": 0,
            "lobo-camp": 357,
          }[slug];
          assert.ok(Math.abs(registered.x) < 1 && Math.abs(registered.y - offset) < 1,
            `${engine} ${width} ${slug} hero foreground position`);
        }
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
